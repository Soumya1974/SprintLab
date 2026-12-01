import { User } from "../../models/userDbSchema.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import { otpEmailTemplate } from "../../templates/otpEmailTemplate.js"

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

async function issueAuthTokens(user, res, message = "Logged in Successfully") {
    const accessToken = jwt.sign({
        id: user._id
    }, process.env.JWT_SECRET, {
        expiresIn: "1d"
    });

    const refreshToken = jwt.sign({
        id: user._id
    }, process.env.JWT_SECRET, {
        expiresIn: "7d"
    });

    user.refreshToken = await bcrypt.hash(refreshToken, 10);
    await user.save();

    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: "none",
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    return res.status(200).json({
        message,
        user: {
            name: user.name,
            email: user.email
        },
        accessToken
    });
}


//Nodemailer setup
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_ID,
        pass: process.env.PASS_CODE,
    }
});

//Generate 6 digit otp
const generateOtp = () => crypto.randomInt(100000, 999999).toString();

export const handleUserSignup = async (req, res) => {
    try {

        const { name, email, password } = req.body;

        const userExists = await User.findOne({ email });

        if (userExists && userExists.isVerified) return res.status(400).json({
            message: "Email already exists"
        })

        if (userExists && !userExists.isVerified) {

            const existingUserHashedPassword = await bcrypt.hash(password, 10);

            const existingUserVerificationOtp = generateOtp();
            const existingUserVerificationOtpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 Minutes

            const existingUserHashedOtp = await bcrypt.hash(existingUserVerificationOtp, 10);

            await User.findByIdAndUpdate(
                userExists._id,
                {
                    name,
                    password: existingUserHashedPassword,
                    otp: existingUserHashedOtp,
                    otpExpiry: existingUserVerificationOtpExpiry
                });

            await transporter.sendMail({
                from: `"SprintLab" <${process.env.EMAIL_ID}>`,
                to: email,
                subject: "SprintLab verification code",
                text: `Your OTP is ${existingUserVerificationOtp}`,
                html: otpEmailTemplate(existingUserVerificationOtp, { expiresInMinutes: 10 }),
            });

            return res.status(200).json({
                message: "Verify email to continue"
            })
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const otp = generateOtp();
        const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 Minutes

        const hashedOtp = await bcrypt.hash(otp, 10);

        const saveUser = await User.create({
            name,
            email,
            password: hashedPassword,
            otp: hashedOtp,
            otpExpiry
        });

        await transporter.sendMail({
            from: `"SprintLab" <${process.env.EMAIL_ID}>`,
            to: email,
            subject: "SprintLab verification code",
            text: `Your OTP is ${otp}`,
            html: otpEmailTemplate(otp, { expiresInMinutes: 10 }),
        });

        res.status(200).json({
            message: "Verify email to continue"
        })
    }
    catch (err) {
        res.status(500).json({
            message: err.message
        })
    }
}

export const handleUserLogin = async (req, res) => {

    try {
        const { email, password } = req.body;
        const userExists = await User.findOne({ email });

        if (!userExists) return res.status(401).json({
            message: "Invalid email or password"
        })

        if ( userExists && !userExists.isVerified ){
            return res.status(400).json({
                message: "User is not verified"
            })
        }

        if (!userExists.password) {
            return res.status(400).json({
                message: "This account uses Google Sign-In. Please continue with Google."
            });
        }

        const matchPassword = await bcrypt.compare(password, userExists.password);

        if (!matchPassword) return res.status(401).json({
            message: "Invalid email or password"
        })

        return await issueAuthTokens(userExists, res, "Logged in Successfully");

    }
    catch (err) {
        res.status(500).json({
            message: err.message
        })
    }
}

export const handleGoogleAuth = async (req, res) => {
    try {
        const { credential } = req.body;

        if (!credential) {
            return res.status(400).json({
                message: "Missing Google credential"
            });
        }

        if (!process.env.GOOGLE_CLIENT_ID) {
            return res.status(500).json({
                message: "Google OAuth is not configured on the server"
            });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID,
        });

        const payload = ticket.getPayload();
        if (!payload || !payload.email || !payload.email_verified) {
            return res.status(400).json({
                message: "Unable to verify Google account email"
            });
        }

        const { sub: googleId, email, name, picture } = payload;

        let user = await User.findOne({ email });

        if (!user) {
            user = await User.create({
                name: name || email.split("@")[0],
                email,
                avatar: picture || "",
                authProvider: "google",
                googleId,
                isVerified: true,
            });
        } else {
            if (!user.googleId) user.googleId = googleId;
            if (!user.isVerified) user.isVerified = true;
            if (!user.avatar && picture) user.avatar = picture;
        }

        return await issueAuthTokens(user, res, "Logged in with Google successfully");
    } catch (err) {
        return res.status(401).json({
            message: "Invalid or expired Google credential"
        });
    }
}

export const handleCreateNewAccessToken = async (req, res) => {

    const getRefreshToken = req.cookies.refreshToken;

    if (!getRefreshToken) return res.status(401).json({
        message: "Missing refreshtoken"
    })

    try {
        const decoded = jwt.verify(getRefreshToken, process.env.JWT_SECRET);

        const getUserData = await User.findById(decoded.id);

        if (!getUserData) return res.status(403).json({
            message: "No such record found"
        })

        const isMatch = await bcrypt.compare(getRefreshToken, getUserData.refreshToken);

        if (!isMatch) return res.status(403).json({
            message: "Refreshtoken didn't matched"
        })

        const accessToken = jwt.sign({
            id: getUserData._id
        }, process.env.JWT_SECRET, {
            expiresIn: "1d"
        })

        const refreshToken = jwt.sign({
            id: getUserData._id
        }, process.env.JWT_SECRET, {
            expiresIn: "7d"
        })

        const hashedRefreshToken = await bcrypt.hash(refreshToken, 10);

        await User.findByIdAndUpdate(
            getUserData._id,
            {
                refreshToken: hashedRefreshToken
            }
        )

        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: true,
            sameSite: "none",
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });

        res.status(200).json({
            user: {
                name: getUserData.name,
                email: getUserData.email
            },
            accessToken
        });
    }
    catch (err) {
        return res.status(403).json({
            message: "Invalid refresh token"
        });
    }
}

export const handleUserLogout = async (req, res) => {
    const refreshToken = req.cookies.refreshToken;

    try {
        // No refresh token
        if (!refreshToken) {
            return res.status(200).json({
                message: "Already logged out"
            });
        }

        const decoded = jwt.verify(
            refreshToken,
            process.env.JWT_SECRET
        );

        const user = await User.findById(decoded.id);

        if (user) {
            user.refreshToken = null;
            await user.save();
        }

    } catch (err) {
        console.log("Logout token error:", err.message);
    }

    // Always clear the cookie
    res.clearCookie("refreshToken", {
        httpOnly: true,
        secure: true,
        sameSite: "none",
    });

    return res.status(200).json({
        message: "Logged out successfully"
    });
};