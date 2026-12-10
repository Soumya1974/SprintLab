import { User } from "../../models/userDbSchema.js";
import { invalidateWorkspaceCache } from "../../utils/cache.js";
import { canEditWorkspace, findAuthorizedWorkspace, isValidObjectId } from "../../utils/workspaceAuth.js";
import { Workspace } from "../../models/workSpaceDbSchema.js";
import { Invitation } from "../../models/invitationDbSchema.js";
import crypto from "crypto";
import nodemailer from "nodemailer";
import { getInviteEmailTemplate } from "../../templates/getInviteEmailTemplate.js";
import bcrypt from 'bcrypt';
import { logActivity } from "../../utils/logActivity.js";
import { io } from "../../socket.js";
import { Activity } from "../../models/activityDbSchema.js";
import dotenv from "dotenv";

dotenv.config();


// Nodemailer setup
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_ID,
        pass: process.env.PASS_CODE,
    }
});

// Generate 6 digit otp
const generateOtp = () => crypto.randomInt(100000, 999999).toString();

export const handleSendInvitation = async (req, res) => {
    try {
        const { email, role } = req.body;
        const workspaceId = req.params.workspaceData;
        const { id } = req.user;

        const normalizedEmail = email.toLowerCase().trim();
        console.log(normalizedEmail);

        const { workspace, error } = await findAuthorizedWorkspace(workspaceId, id);
        if (error) {
            return res.status(error.status).json({ message: error.message });
        }

        if (!canEditWorkspace(workspace, id)) {
            return res.status(403).json({
                message: "Only workspace owners and team members can send invitations"
            });
        }

        const existingInvitation = await Invitation.findOne({
            workspaceId: workspace._id,
            email: normalizedEmail
        });

        if (existingInvitation) {
            if (
                existingInvitation.status === "rejected" ||
                existingInvitation.status === "expired" ||
                existingInvitation.expiresAt < Date.now()
            ) {
                await Invitation.findByIdAndDelete(existingInvitation._id);
            } else {
                return res.status(400).json({
                    message: "User has already been invited to this workspace"
                });
            }
        }

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            const alreadyMember = workspace.members.some(
                member => member.user?.toString() === existingUser._id.toString()
            );

            if (alreadyMember) {
                return res.status(400).json({
                    message: "User is already a member of this workspace"
                });
            }
        }

        const token = crypto.randomBytes(16).toString("hex");

        const expiresAt = new Date(
            Date.now() + 7 * 24 * 60 * 60 * 1000
        );

        const invitation = new Invitation({
            workspaceId: workspace._id,
            email: normalizedEmail,
            role,
            token,
            expiresAt,
            invitedBy: id
        });

        await invitation.save();

        const inviteLink =
            `${process.env.FRONTEND_URL}/invite/${token}`;

        try {
            await transporter.sendMail({
                from: `"SprintLab" <${process.env.EMAIL_ID}>`,
                to: normalizedEmail,
                subject: "SprintLab Invitation",
                text: `You have been invited to join ${workspace.title}.`,
                html: getInviteEmailTemplate({
                    role,
                    inviteLink,
                    workspaceName: workspace.title
                })
            });
        } catch (mailErr) {
            await Invitation.findByIdAndDelete(invitation._id);
            throw mailErr;
        }

        const activity = await logActivity({
            workspaceId: invitation.workspaceId,
            userId: invitation.invitedBy,
            action: "MEMBER_INVITED",
            targetId: invitation.workspaceId,
            targetType: "Member",
            details: {
                email: invitation.email,
                role: invitation.role,
            }
        });

        const populatedActivity = await Activity.findById(activity._id).populate("userId", "name avatar");

        io.to(populatedActivity.workspaceId.toString()).emit(
            "activity:new",
            populatedActivity
        );

        return res.status(200).json({
            message: "Invitation sent successfully",
            invitation,
        });

    }

    catch (err) {
        console.error(err);
        res.status(500).json({
            message: err.message
        })
    }
}

export const handleGetWorkspaceInvitations = async (req, res) => {
    try {
        const workspaceId = req.params.workspaceData;
        const { id } = req.user;

        const { workspace, error } = await findAuthorizedWorkspace(workspaceId, id);
        if (error) {
            return res.status(error.status).json({ message: error.message });
        }

        if (!canEditWorkspace(workspace, id)) {
            return res.status(403).json({
                message: "Only workspace owners and team members can view invitations",
            });
        }

        const now = new Date();
        const invitations = await Invitation.find({ workspaceId })
            .populate("invitedBy", "name email")
            .sort({ createdAt: -1 })
            .lean();

        const normalized = invitations.map((inv) => ({
            ...inv,
            status:
                inv.status === "pending" && inv.expiresAt && new Date(inv.expiresAt) < now
                    ? "expired"
                    : inv.status,
        }));

        return res.status(200).json({ invitations: normalized });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: err.message || "Failed to load invitations" });
    }
};

export const handleDeleteInvitation = async (req, res) => {
    try {
        const { workspaceData: workspaceId, invitationId } = req.params;
        const { id } = req.user;

        if (!isValidObjectId(invitationId)) {
            return res.status(400).json({ message: "Invalid invitation ID" });
        }

        const { workspace, error } = await findAuthorizedWorkspace(workspaceId, id);
        if (error) {
            return res.status(error.status).json({ message: error.message });
        }

        if (!canEditWorkspace(workspace, id)) {
            return res.status(403).json({
                message: "Only workspace owners and team members can delete invitations",
            });
        }

        const deleted = await Invitation.findOneAndDelete({
            _id: invitationId,
            workspaceId,
        });

        if (!deleted) {
            return res.status(404).json({ message: "Invitation not found" });
        }

        return res.status(200).json({
            message: "Invitation deleted successfully",
            invitationId,
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({ message: err.message || "Failed to delete invitation" });
    }
};

export const handleGetInvitationDetails = async (req, res) => {
    try {
        const { token } = req.params;

        const invitation = await Invitation.findOne({ token })
            .populate("invitedBy", "name")
            .populate("workspaceId", "title");


        if (!invitation) {
            return res.status(404).json({
                success: false,
                message: "Invitation not found or expired"
            });
        }

        if (invitation.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "Invitation is no longer valid"
            });
        }

        return res.status(200).json({
            success: true,
            invitation: {
                workspaceName: invitation.workspaceId.title,
                invitedBy: invitation.invitedBy.name,
                role: invitation.role,
                email: invitation.email
            }
        });
    }
    catch (err) {
        console.error(err);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        });
    }
}

export const handleAcceptInvitation = async (req, res) => {
    try {
        const { token } = req.params;
        const { id } = req.user;

        const invitation = await Invitation.findOne({ token })
            .populate("workspaceId", "title owner members")
            .populate("userData", "name avatar")

        if (!invitation) {
            return res.status(404).json({
                message: "Unable to find invitation"
            });
        }

        if (!invitation.workspaceId) {
            return res.status(404).json({
                message: "Workspace no longer exists"
            });
        }

        if (invitation.expiresAt < new Date()) {
            invitation.status = "expired";
            await invitation.save();

            return res.status(400).json({
                message: "Invitation has expired"
            });
        }

        if (invitation.status !== "pending") {
            return res.status(400).json({
                message: "Invitation is no longer valid"
            });
        }

        const isOwner = invitation.workspaceId.owner?.toString() === req.user.id;
        const alreadyMember = invitation.workspaceId.members.some(
            member => member.user?.toString() === req.user.id
        );

        if (isOwner || alreadyMember) {
            return res.status(400).json({
                message: "You are already a member"
            });
        }

        invitation.workspaceId.members = invitation.workspaceId.members.filter(
            (m) => Boolean(m.user)
        );
        invitation.workspaceId.members.push({
            user: req.user.id,
            role: invitation.role
        });

        await invitation.workspaceId.save();
        await invalidateWorkspaceCache(invitation.workspaceId._id);

        invitation.status = "accepted";
        await invitation.save();

        const user = await User.findById(id).select("name avatar");

        const activity = await logActivity({
            workspaceId: invitation.workspaceId._id,
            userId: user._id,
            action: "MEMBER_JOINED",
            targetId: invitation.workspaceId._id,
            targetType: "Member",
            details: {
                memberName: user.name,
                memberAvatar: user.avatar,
                email: invitation.email,
                role: invitation.role,
                workspace: invitation.workspaceId.title,
            }
        });

        const populatedActivity = await Activity.findById(activity._id).populate("userId", "name avatar");
        const updatedWorkspace = await Workspace.findById(invitation.workspaceId._id)
            .populate("owner", "name email avatar")
            .populate("members.user", "name email avatar");

        if (updatedWorkspace) {
            io.to(invitation.workspaceId._id.toString()).emit("workspace:updated", updatedWorkspace);
        }
        if (populatedActivity) {
            io.to(populatedActivity.workspaceId.toString()).emit(
                "activity:new",
                populatedActivity
            );
        }

        return res.status(200).json({
            message: `You have joined as ${invitation.role}`
        });
    }
    catch (err) {
        console.error(err);

        return res.status(500).json({
            message: "Internal Server Error"
        });
    }
}

export const handleRejectInvitation = async (req, res) => {
    try {
        const { token } = req.params;

        const invitation = await Invitation.findOne({ token });
        if (!invitation) {
            return res.status(404).json({
                message: "Unable to find invitation",
            });
        }

        if (invitation.expiresAt < new Date()) {
            invitation.status = "expired";
            await invitation.save();
            return res.status(400).json({
                message: "Invitation has expired",
            });
        }

        if (invitation.status !== "pending") {
            return res.status(400).json({
                message: "Invitation is no longer valid",
            });
        }

        invitation.status = "rejected";
        await invitation.save();

        return res.status(200).json({
            message: "Invitation declined",
        });
    } catch (err) {
        console.error(err);
        return res.status(500).json({
            message: "Internal Server Error",
        });
    }
};