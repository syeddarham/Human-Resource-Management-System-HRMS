"use client";
import Input from "@/components/form/input/InputField";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { EyeCloseIcon, EyeIcon } from "@/icons";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

export default function AddCompanyForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    const formData = new FormData(event.currentTarget);
    const companyName = String(formData.get("companyName") ?? "").trim();
    const firstName = String(formData.get("firstName") ?? "").trim();
    const lastName = String(formData.get("lastName") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    // Client-side validation
    if (!companyName || !firstName || !lastName || !email || !password) {
      setErrorMessage("All fields are required.");
      setIsSubmitting(false);
      return;
    }
    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch("/api/companies", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ companyName, firstName, lastName, email, password }),
      });

      let result: { message?: string } = {};
      try {
        result = await response.json();
      } catch {
        // non-JSON response
      }

      if (response.status === 401) {
        setErrorMessage(
          "Unauthorized: You must be logged in as a Super Admin to create companies. " +
          (result.message ?? "")
        );
        return;
      }

      if (!response.ok) {
        setErrorMessage(result.message ?? `Error ${response.status}: Unable to create company.`);
        return;
      }

      setSuccessMessage("Company created successfully! Redirecting...");
      setTimeout(() => {
        router.push("/super-admin/companies?success=1");
        router.refresh();
      }, 1000);
    } catch (error) {
      setErrorMessage("Network error — unable to reach the server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full">
      <form onSubmit={handleSubmit}>
        <div className="space-y-5">
          <div>
            <Label>
              Company Name<span className="text-error-500">*</span>
            </Label>
            <Input
              name="companyName"
              type="text"
              placeholder="Enter company name"
            />
          </div>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="sm:col-span-1">
              <Label>
                Admin First Name<span className="text-error-500">*</span>
              </Label>
              <Input
                name="firstName"
                type="text"
                placeholder="Admin first name"
              />
            </div>
            <div className="sm:col-span-1">
              <Label>
                Admin Last Name<span className="text-error-500">*</span>
              </Label>
              <Input
                name="lastName"
                type="text"
                placeholder="Admin last name"
              />
            </div>
          </div>
          <div>
            <Label>
              Admin Email<span className="text-error-500">*</span>
            </Label>
            <Input
              name="email"
              type="email"
              placeholder="Admin email"
            />
          </div>
          <div>
            <Label>
              Admin Password<span className="text-error-500">*</span>
            </Label>
            <div className="relative">
              <Input
                name="password"
                placeholder="Temporary password (min 8 chars)"
                type={showPassword ? "text" : "password"}
              />
              <span
                onClick={() => setShowPassword(!showPassword)}
                className="absolute z-30 -translate-y-1/2 cursor-pointer right-4 top-1/2"
              >
                {showPassword ? (
                  <EyeIcon className="fill-gray-500 dark:fill-gray-400" />
                ) : (
                  <EyeCloseIcon className="fill-gray-500 dark:fill-gray-400" />
                )}
              </span>
            </div>
          </div>

          {/* Error message */}
          {errorMessage && (
            <div className="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-600 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400">
              {errorMessage}
            </div>
          )}

          {/* Success message */}
          {successMessage && (
            <div className="rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-700 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-400">
              {successMessage}
            </div>
          )}

          <div>
            <Button className="w-full" size="sm" disabled={isSubmitting} type="submit">
              {isSubmitting ? "Creating..." : "Create Company"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
