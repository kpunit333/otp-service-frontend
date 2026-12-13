import React from "react";
import { AuthCard } from "@/features/auth/components/auth-card";

export const metadata = {
  title: "Sign In | Orion Security",
  description: "Sign in to access your OTP verification console",
};

export default function LoginPage() {
  return <AuthCard defaultTab="login" />;
}
