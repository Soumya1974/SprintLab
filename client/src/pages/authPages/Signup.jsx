import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Info } from "lucide-react";
import AuthLayout from "../../components/authComponents/AuthLayout";
import FormField from "../../components/authComponents/FormField";
import toast from 'react-hot-toast';
import {
  validateName,
  validateEmail,
  validatePassword,
} from "../../utils/validators";
import { Link, useLocation, useNavigate } from "react-router-dom";
import useAuthStore from "../../store/authStore";
import api from "../../api/axios";
import GoogleAuthButton from "../../components/authComponents/GoogleAuthButton";

const SIGNUP_IMAGE =
  "https://res.cloudinary.com/jekcarsz/image/upload/f_auto,q_auto,c_limit,w_1200/v1795993787/workspace_indvh3.jpg";

const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (v) => v.length >= 8 },
  { label: "At least one uppercase letter (A-Z)", test: (v) => /[A-Z]/.test(v) },
  { label: "At least one number (0-9)", test: (v) => /[0-9]/.test(v) },
];

export default function Signup() {

  const navigate = useNavigate();
  const location = useLocation();
  const prefilledEmail = location.state?.email || "";
  const setEmail = useAuthStore((state) => state.setEmail);
  const setSignupProgress = useAuthStore((state) => state.setSignupProgress);

  const [step, setStep] = useState(1);
  const [showPasswordInfo, setShowPasswordInfo] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: prefilledEmail,
    password: "",
  });
  const [touched, setTouched] = useState({});
  const [agreed, setAgreed] = useState(false);
  const [agreedTouched, setAgreedTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const errors = {
    name: validateName(form.name),
    email: validateEmail(form.email),
    password: validatePassword(form.password),
  };

  const isStepOneValid = !errors.email && !errors.password && agreed;
  const isStepTwoValid = !errors.name;

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (submitError) setSubmitError("");
  }

  function handleBlur(e) {
    const { name } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
  }

  function handleNextStep(e) {
    e.preventDefault();
    setTouched((prev) => ({
      ...prev,
      email: true,
      password: true,
    }));
    setAgreedTouched(true);
    if (!isStepOneValid) return;
    setStep(2);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (step === 1) {
      handleNextStep(e);
      return;
    }

    setTouched((prev) => ({ ...prev, name: true }));
    if (!isStepTwoValid) return;

    setSubmitting(true);
    setSubmitError("");

    const { name, email, password } = form;

    if (!name || !email || !password) {
      toast.error("All fields are required");
      setSubmitting(false);
      return;
    }

    try {
      const response = await api.post('/api/signup', {
        name,
        email,
        password
      },
        {
          withCredentials: true
        }
      )

      setEmail(email);
      setSignupProgress(true);

      if (response.status === 200) {

        toast.success(response.data.message);

        setTimeout(() => {
          navigate('/verifyotp');
        }, 1000);

      }
    }
    catch (err) {
      switch (err.response?.status) {

        case 400:
          toast.error(err.response.data.message);
          break;

        case 406:
          toast.error(err.response.data.errors[0].message);
          break;

        case 500:
          toast.error("Internal Server Error");
          break;

        default:
          toast.error("Something went wrong");
      }
    }
    finally {
      setSubmitting(false);
    }

  }

  return (
    <AuthLayout
      image={SIGNUP_IMAGE}
      imageAlt="SprintLab focused team workspaces"
      title={step === 1 ? "Create your account" : "What should we call you?"}
      footer={
        <p className="text-sm text-slate-500">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-blue-600 hover:text-blue-700 transition-colors duration-150"
          >
            Log in
          </Link>
        </p>
      }
    >
      {/* 2-step indicator */}
      <div className="flex items-center justify-between text-xs font-medium text-slate-500 mb-5">
        <span>Step {step} of 2</span>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        {submitError && (
          <div className="mb-4 rounded-lg bg-rose-50 border border-rose-100 px-3.5 py-2.5 text-sm text-rose-600 animate-fade-in-down">
            {submitError}
          </div>
        )}

        {step === 1 ? (
          <div className="animate-fade-in-up">
            <FormField
              label="Email"
              type="email"
              name="email"
              placeholder="you@company.com"
              value={form.email}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.email}
              touched={touched.email}
              showValid
            />

            <FormField
              label="Password"
              type="password"
              name="password"
              placeholder="Create a password"
              value={form.password}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.password}
              touched={touched.password}
              rightSlot={
                <div
                  className="relative"
                  onMouseEnter={() => setShowPasswordInfo(true)}
                  onMouseLeave={() => setShowPasswordInfo(false)}
                >
                  <button
                    type="button"
                    onClick={() => setShowPasswordInfo((prev) => !prev)}
                    aria-label="Password format requirements"
                    aria-expanded={showPasswordInfo}
                    className="inline-flex items-center justify-center h-5 w-5 rounded-full text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    <Info className="h-3.5 w-3.5" />
                  </button>

                  {showPasswordInfo && (
                    <div
                      role="tooltip"
                      className="absolute right-0 top-full mt-2 z-20 w-64 bg-white p-3.5 text-left shadow-md animate-fade-in-up"
                    >
                      <p className="text-xs font-semibold text-slate-800 mb-2">
                        Password must include:
                      </p>
                      <ul className="space-y-1.5">
                        {PASSWORD_RULES.map((rule) => {
                          const met = rule.test(form.password);
                          return (
                            <li
                              key={rule.label}
                              className={`flex items-center gap-2 text-xs ${
                                met ? "text-gray-400 font-medium" : "text-slate-500"
                              }`}
                            >
                              <Check
                                className={`h-3.5 w-3.5 shrink-0 ${
                                  met ? "text-emerald-500" : "text-slate-300"
                                }`}
                              />
                              {rule.label}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              }
            />

            <label className="flex items-start gap-2 mb-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => {
                  setAgreed(e.target.checked);
                  setAgreedTouched(true);
                }}
                className="h-4 w-4 mt-0.5 rounded border-slate-300 text-blue-600 focus:ring-blue-200 cursor-pointer shrink-0"
              />
              <span className="text-sm text-slate-600 leading-snug">
                I agree to the{" "}
                <span className="font-medium text-blue-600 hover:text-blue-700 cursor-pointer">
                  Terms of Service
                </span>{" "}
                and{" "}
                <span className="font-medium text-blue-600 hover:text-blue-700 cursor-pointer">
                  Privacy Policy
                </span>
              </span>
            </label>
            {agreedTouched && !agreed && (
              <p className="mb-4 text-xs text-rose-500 animate-fade-in-down">
                You must agree to the terms to continue
              </p>
            )}

            <button
              type="submit"
              className={`w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-sm font-medium hover:cursor-pointer py-2.5 transition-all duration-150 ${
                agreedTouched && !agreed ? "mt-0" : "mt-5"
              }`}
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="animate-fade-in-up">
            <FormField
              label="Full name"
              name="name"
              placeholder="Jordan Lee"
              value={form.name}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.name}
              touched={touched.name}
              showValid
            />

            <div className="flex items-center gap-3 mt-5">
              <button
                type="button"
                onClick={() => setStep(1)}
                disabled={submitting}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium px-4 py-2.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed active:scale-[0.98] text-white text-sm font-medium hover:cursor-pointer py-2.5 transition-all duration-150"
              >
                {submitting ? (
                  <>
                    <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                    Creating account...
                  </>
                ) : (
                  "Create account"
                )}
              </button>
            </div>
          </div>
        )}
      </form>

      {step === 1 && <GoogleAuthButton mode="signup" />}
    </AuthLayout>
  );
}