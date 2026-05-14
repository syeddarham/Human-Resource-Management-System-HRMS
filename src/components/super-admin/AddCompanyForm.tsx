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

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    const formData = new FormData(event.currentTarget);
    const companyName = String(formData.get("companyName") ?? "").trim();
    const firstName = String(formData.get("firstName") ?? "").trim();
    const lastName = String(formData.get("lastName") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");

    try {
      const response = await fetch("/api/companies", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ companyName, firstName, lastName, email, password }),
      });

      const result = (await response.json()) as { message?: string };

      if (!response.ok) {
        setErrorMessage(result.message ?? "Unable to create company.");
        return;
      }

      router.push("/super-admin/companies?success=1");
      router.refresh();
    } catch (error) {
      setErrorMessage("Unable to create right now.");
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
                placeholder="Temporary password"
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
          {errorMessage && (
            <div className="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-600 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400">
              {errorMessage}
            </div>
          )}
          <div>
            <Button className="w-full" size="sm" disabled={isSubmitting}>
              {isSubmitting ? "Creating..." : "Create Company"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
