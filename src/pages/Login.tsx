import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { toast } from "sonner";
import { login as firebaseLogin, signup as firebaseSignup, signInWithGoogle } from "@/auth";

type UserRole = "student" | "teacher";

const Login: React.FC = () => {
  const [role, setRole] = useState<UserRole>("student");
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (isLogin) {
        // 🔐 LOGIN
        const res = await firebaseLogin(
          formData.email,
          formData.password
        );

        localStorage.setItem("role", res.role);
        localStorage.setItem("uid", res.user.uid);

        toast.success(`Logged in as ${res.role}`);
        navigate(res.role === "teacher" ? "/teacher-dashboard" : "/student-dashboard");
      } else {
        // 📝 SIGNUP
        if (!formData.name) {
          toast.error("Name is required");
          setIsSubmitting(false);
          return;
        }

        const user = await firebaseSignup(
          formData.name,
          formData.email,
          formData.password,
          role
        );

        localStorage.setItem("role", role);
        localStorage.setItem("uid", user.uid);

        toast.success("Account created successfully");
        navigate(role === "teacher" ? "/teacher-dashboard" : "/student-dashboard");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Authentication failed"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    try {
      const res = await signInWithGoogle();
      localStorage.setItem("role", res.role);
      localStorage.setItem("uid", res.user.uid);
      toast.success(`Logged in as ${res.role}`);
      navigate(res.role === "teacher" ? "/teacher-dashboard" : "/student-dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Google sign-in failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="space-y-2">
          <CardTitle className="text-3xl text-center">TrackIt</CardTitle>
          <CardDescription className="text-center">
            {isLogin ? "Sign in to your account" : "Create a new account"}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Role Selection */}
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={role === "student" ? "default" : "outline"}
                onClick={() => setRole("student")}
              >
                Student
              </Button>
              <Button
                type="button"
                variant={role === "teacher" ? "default" : "outline"}
                onClick={() => setRole("teacher")}
              >
                Teacher
              </Button>
            </div>

            {/* Name (Signup only) */}
            {!isLogin && (
              <div className="space-y-1">
                <label className="text-sm font-medium">Full Name</label>
                <Input
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="John Doe"
                />
              </div>
            )}

            {/* Email */}
            <div className="space-y-1">
              <label className="text-sm font-medium">Email</label>
              <Input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
              />
            </div>

            {/* Password */}
            <div className="space-y-1">
              <label className="text-sm font-medium">Password</label>
              <Input
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                required
              />
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting
                ? "Loading..."
                : isLogin
                ? "Sign In"
                : "Create Account"}
            </Button>

            <div className="pt-2">
              <Button type="button" variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={isSubmitting}>
                Sign in with Google
              </Button>
            </div>

            {/* Toggle */}
            <div className="text-center text-sm">
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setFormData({ email: "", password: "", name: "" });
                }}
                className="text-blue-600 hover:underline font-medium"
              >
                {isLogin ? "Sign up" : "Sign in"}
              </button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
