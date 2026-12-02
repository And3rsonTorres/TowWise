"use client";
import React, { useState, useEffect } from "react";
import { ContactSchema } from "@/app/lib/utils/Validations";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Button, Input, Textarea, Card, CardBody, Select, SelectItem } from "@heroui/react";
import { DARK_SELECT_CLASSES } from "../primitives/TelemetryPrimitives";

type ContactFormData = z.infer<typeof ContactSchema>;

interface ContactFormProps {
  initialVehicleContext?: { Year?: number; Make?: string; Model?: string; Trim?: string; VIN?: string } | null;
  onClearVehicleContext?: () => void;
}

const FEEDBACK_TYPES = [
  { key: "general", label: "💬 General Feedback / Question" },
  { key: "missing_vehicle", label: "🚗 Request Missing Vehicle Model" },
  { key: "incorrect_spec", label: "⚠️ Report Inaccurate Towing Limit" },
  { key: "feature_request", label: "💡 Feature or Improvement Idea" },
];

const FIELD_CLASSES = {
  label: "text-ink-muted font-medium group-data-[filled=true]:text-ink",
  input: "text-ink font-medium text-base",
  inputWrapper: "bg-surface-deep/50 border-edge-strong data-[hover=true]:border-primary",
};

const TOAST_OPTS = { duration: 4000, position: "bottom-center" as const };

const ContactForm: React.FC<ContactFormProps> = ({ initialVehicleContext, onClearVehicleContext }) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackType, setFeedbackType] = useState("general");
  const [rating, setRating] = useState<number | undefined>();
  const [vehicleContext, setVehicleContext] = useState(initialVehicleContext);

  useEffect(() => {
    if (initialVehicleContext) setVehicleContext(initialVehicleContext);
  }, [initialVehicleContext]);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ContactFormData>({
    resolver: zodResolver(ContactSchema),
    defaultValues: { FeedbackType: "general" },
  });

  const onSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, FeedbackType: (feedbackType as any) || "general", Rating: rating, VehicleContext: vehicleContext || undefined }),
      });
      const result = await response.json();
      if (response.ok) {
        toast.success(result.savedToDatabase ? "Your feedback was saved to the database! Thank you!" : "Your feedback has been received! Thank you!", TOAST_OPTS);
        reset();
        setRating(undefined);
        onClearVehicleContext?.();
        setVehicleContext(null);
      } else {
        toast.error(result.error?.message || "Failed to send feedback. Please try again.", TOAST_OPTS);
      }
    } catch {
      toast.error("Network error while submitting feedback. Please check your connection.", TOAST_OPTS);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="feedback-section" className="w-full max-w-2xl mx-auto px-4 my-12">
      <Card className="bg-surface/80 border border-edge shadow-2xl backdrop-blur-md p-4 sm:p-8">
        <CardBody>
          <div className="text-center mb-6">
            <span className="text-xs uppercase tracking-widest text-primary font-bold">User Feedback &amp; Inquiries</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-ink mt-1">Feedback &amp; Contact</h2>
            <p className="text-sm text-ink-muted mt-2">
              Help us expand TowWise! Request missing vehicle models, suggest new features, or let us know how your towing experience went.
            </p>
          </div>

          {vehicleContext && (vehicleContext.Make || vehicleContext.Model) && (
            <div className="mb-4 p-3 bg-teal-500/10 border border-teal-500/30 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-teal-700 dark:text-teal-200">
                <span>📌</span>
                <span>Referencing: <strong>{vehicleContext.Year} {vehicleContext.Make} {vehicleContext.Model} {vehicleContext.Trim || ""}</strong></span>
              </div>
              <Button size="sm" variant="light" color="primary" className="h-6 text-xs" onPress={() => { setVehicleContext(null); onClearVehicleContext?.(); }}>
                Clear
              </Button>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Select label="Feedback Category" placeholder="Choose category" variant="bordered" color="primary" selectedKeys={[feedbackType]} onChange={(e) => setFeedbackType(e.target.value)} className="text-base" classNames={DARK_SELECT_CLASSES}>
              {FEEDBACK_TYPES.map((t) => (
                <SelectItem key={t.key} value={t.key} textValue={t.label} className="text-ink data-[hover=true]:bg-surface-raised data-[hover=true]:text-ink font-medium">
                  {t.label}
                </SelectItem>
              ))}
            </Select>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {([
                { name: "Name", type: "text", label: "Your Name", placeholder: "Enter your name", autoComplete: "name" },
                { name: "Email", type: "email", label: "Email Address", placeholder: "name@example.com", autoComplete: "email" },
              ] as const).map((f) => (
                <Input
                  key={f.name}
                  type={f.type}
                  label={f.label}
                  placeholder={f.placeholder}
                  id={f.name}
                  autoComplete={f.autoComplete}
                  variant="bordered"
                  isInvalid={!!errors[f.name]}
                  errorMessage={errors[f.name]?.message}
                  color={errors[f.name] ? "danger" : "primary"}
                  {...register(f.name)}
                  className="w-full text-base"
                  classNames={FIELD_CLASSES}
                />
              ))}
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-surface-raised/40 border border-edge">
              <span id="rating-label" className="text-xs sm:text-sm text-ink-muted font-medium">App Satisfaction Rating (optional):</span>
              <div role="radiogroup" aria-labelledby="rating-label" className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    onClick={() => setRating(rating === star ? undefined : star)}
                    className="text-xl transition-transform hover:scale-125 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                    aria-label={`${star} star${star > 1 ? "s" : ""}`}
                  >
                    {rating && rating >= star ? "⭐" : "☆"}
                  </button>
                ))}
              </div>
            </div>

            <Textarea
              label="Your Message or Vehicle Request Details"
              id="Message"
              variant="bordered"
              placeholder={feedbackType === "missing_vehicle" ? "Provide vehicle Year, Make, Model, Trim, Engine, or VIN that you would like added to TowWise..." : "Share your questions, feedback, or ideas..."}
              isInvalid={!!errors.Message}
              errorMessage={errors.Message?.message}
              color={errors.Message ? "danger" : "primary"}
              {...register("Message")}
              minRows={4}
              className="w-full text-base"
              classNames={FIELD_CLASSES}
            />

            <Button type="submit" color="primary" className="w-full font-bold text-base py-6 shadow-lg" size="lg" variant="shadow" isLoading={isSubmitting}>
              {isSubmitting ? "Submitting Feedback..." : "Submit Feedback"}
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
};

export default ContactForm;
