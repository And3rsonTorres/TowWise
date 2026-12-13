"use client";
import React, { useState } from "react";
import { ContactSchema } from "@/app/lib/utils/Validations";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Button, Input, Textarea, Card, CardBody, Select, SelectItem } from "@heroui/react";
import { DARK_SELECT_CLASSES } from "../primitives/TelemetryPrimitives";
import { useLocale, type MessageKey } from "@/app/lib/i18n";

type ContactFormInput = z.input<typeof ContactSchema>;
type ContactFormData = z.output<typeof ContactSchema>;

interface ContactFormProps {
  initialVehicleContext?: { Year?: number; Make?: string; Model?: string; Trim?: string; VIN?: string } | null;
  onClearVehicleContext?: () => void;
}

const FEEDBACK_TYPES: { key: string; labelKey: MessageKey }[] = [
  { key: "general", labelKey: "contact.cat.general" },
  { key: "missing_vehicle", labelKey: "contact.cat.missing" },
  { key: "incorrect_spec", labelKey: "contact.cat.spec" },
  { key: "feature_request", labelKey: "contact.cat.feature" },
];

const FIELD_CLASSES = {
  label: "text-ink-muted font-semibold text-xs pb-1",
  input: "text-ink font-medium text-base placeholder:text-ink-subtle",
  inputWrapper: "bg-surface-deep border-edge-strong data-[hover=true]:border-primary rounded-xl",
};

const TOAST_OPTS = { duration: 4000, position: "bottom-center" as const };

const ContactForm: React.FC<ContactFormProps> = ({ initialVehicleContext, onClearVehicleContext }) => {
  const { t } = useLocale();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackType, setFeedbackType] = useState("general");
  const [rating, setRating] = useState<number | undefined>();
  const [clearedContext, setClearedContext] = useState<ContactFormProps["initialVehicleContext"]>(null);
  const vehicleContext =
    initialVehicleContext && initialVehicleContext !== clearedContext ? initialVehicleContext : null;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ContactFormInput, unknown, ContactFormData>({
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
        toast.success(result.savedToDatabase ? t("contact.savedDbToast") : t("contact.savedLogToast"), TOAST_OPTS);
        reset();
        setRating(undefined);
        onClearVehicleContext?.();
        setClearedContext(initialVehicleContext ?? null);
      } else {
        toast.error(result.error?.message || t("contact.errFailed"), TOAST_OPTS);
      }
    } catch {
      toast.error(t("contact.errNetwork"), TOAST_OPTS);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="feedback-section" className="w-full max-w-2xl mx-auto px-4 my-12">
      <Card className="bg-surface border border-edge shadow-2xl p-4 sm:p-8 rounded-2xl">
        <CardBody>
          <div className="text-center mb-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-ink">{t("contact.title")}</h2>
            <p className="text-sm text-ink-muted mt-1.5">
              {t("contact.subtitle")}
            </p>
          </div>

          {vehicleContext && (vehicleContext.Make || vehicleContext.Model) && (
            <div className="mb-4 p-3 bg-teal-50 dark:bg-teal-950/60 border border-teal-400 dark:border-teal-700 rounded-xl flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs sm:text-sm text-teal-900 dark:text-teal-200">
                <span>📌</span>
                <span>{t("contact.referencing")} <strong>{vehicleContext.Year} {vehicleContext.Make} {vehicleContext.Model} {vehicleContext.Trim || ""}</strong></span>
              </div>
              <Button size="sm" radius="lg" variant="light" color="primary" className="h-7 text-xs font-semibold" onPress={() => { setClearedContext(initialVehicleContext ?? null); onClearVehicleContext?.(); }}>
                {t("contact.clearContext")}
              </Button>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Select
              label={t("contact.category")}
              labelPlacement="outside"
              placeholder={t("contact.categoryPh")}
              variant="bordered"
              color="primary"
              selectedKeys={[feedbackType]}
              onChange={(e) => setFeedbackType(e.target.value)}
              className="text-base"
              classNames={DARK_SELECT_CLASSES}
            >
              {FEEDBACK_TYPES.map((ft) => (
                <SelectItem key={ft.key} textValue={t(ft.labelKey)} className="text-ink data-[hover=true]:bg-surface-raised data-[hover=true]:text-ink font-medium">
                  {t(ft.labelKey)}
                </SelectItem>
              ))}
            </Select>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {([
                { name: "Name", type: "text", label: t("contact.name"), placeholder: t("contact.namePh"), autoComplete: "name" },
                { name: "Email", type: "email", label: t("contact.email"), placeholder: "name@example.com", autoComplete: "email" },
              ] as const).map((f) => (
                <div key={f.name} className="space-y-1.5">
                  <label htmlFor={f.name} className="block text-xs font-semibold text-ink-muted">
                    {f.label}
                  </label>
                  <Input
                    type={f.type}
                    aria-label={f.label}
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
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-surface-deep border border-edge">
              <span id="rating-label" className="text-xs sm:text-sm text-ink-muted font-semibold">{t("contact.ratingLabel")}</span>
              <div role="radiogroup" aria-labelledby="rating-label" className="flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    onClick={() => setRating(rating === star ? undefined : star)}
                    className="w-8 h-8 text-xl transition-transform hover:scale-125 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg flex items-center justify-center"
                    aria-label={star === 1 ? t("contact.starSingle", { n: star }) : t("contact.starPlural", { n: star })}
                  >
                    {rating && rating >= star ? "⭐" : "☆"}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="Message" className="block text-xs font-semibold text-ink-muted">
                {t("contact.message")}
              </label>
              <Textarea
                aria-label={t("contact.message")}
                id="Message"
                variant="bordered"
                placeholder={feedbackType === "missing_vehicle" ? t("contact.missingPh") : t("contact.messagePh")}
                isInvalid={!!errors.Message}
                errorMessage={errors.Message?.message}
                color={errors.Message ? "danger" : "primary"}
                {...register("Message")}
                minRows={4}
                className="w-full text-base"
                classNames={FIELD_CLASSES}
              />
            </div>

            <Button type="submit" color="primary" radius="full" className="w-full font-bold text-base py-6 shadow-lg text-white dark:text-slate-950" size="lg" variant="shadow" isLoading={isSubmitting}>
              {isSubmitting ? "..." : t("contact.submit")}
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
};

export default ContactForm;
