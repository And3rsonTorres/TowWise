"use client";
import React, { useState } from "react";
import { ContactSchema } from "@/app/lib/utils/Validations";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { Button, Input, Textarea, Card, CardBody, Select, SelectItem } from "@heroui/react";
import { DARK_SELECT_CLASSES } from "../primitives/TelemetryPrimitives";
import { TowIcon, type TowIconName } from "../primitives/TowIcons";
import { useLocale, type MessageKey } from "@/app/lib/i18n";

type ContactFormInput = z.input<typeof ContactSchema>;
type ContactFormData = z.output<typeof ContactSchema>;

export interface ContactVehicleContext {
  Year?: number;
  Make?: string;
  Model?: string;
  Trim?: string;
  VIN?: string;
}

interface ContactFormProps {
  initialVehicleContext?: ContactVehicleContext | null;
  onClearVehicleContext?: () => void;
  inModal?: boolean;
  onSuccess?: () => void;
}

const FEEDBACK_TYPES: { key: string; labelKey: MessageKey; icon: TowIconName }[] = [
  { key: "general", labelKey: "contact.cat.general", icon: "chat" },
  { key: "missing_vehicle", labelKey: "contact.cat.missing", icon: "car" },
  { key: "incorrect_spec", labelKey: "contact.cat.spec", icon: "alert" },
  { key: "feature_request", labelKey: "contact.cat.feature", icon: "bulb" },
];

const FIELD_CLASSES = {
  input: "bg-transparent text-ink font-medium text-base placeholder:text-ink-subtle",
  inputWrapper:
    "bg-surface-deep border-edge-strong data-[hover=true]:border-primary group-data-[focus=true]:border-primary rounded-2xl min-h-[48px] px-3.5",
};

const TEXTAREA_CLASSES = {
  input: "bg-transparent text-ink font-medium text-base placeholder:text-ink-subtle min-h-[132px] py-1 leading-relaxed resize-y",
  inputWrapper:
    "bg-surface-deep border-edge-strong data-[hover=true]:border-primary group-data-[focus=true]:border-primary rounded-2xl px-3.5 py-3 min-h-[156px] !h-auto items-start",
};

const TOAST_OPTS = { duration: 4000, position: "bottom-center" as const };

const ContactForm: React.FC<ContactFormProps> = ({
  initialVehicleContext,
  onClearVehicleContext,
  inModal = false,
  onSuccess,
}) => {
  const { t } = useLocale();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const defaultCategory = initialVehicleContext?.Make ? "incorrect_spec" : "general";
  const [feedbackType, setFeedbackType] = useState(defaultCategory);
  const [rating, setRating] = useState<number | undefined>();
  const [clearedContext, setClearedContext] = useState<ContactFormProps["initialVehicleContext"]>(null);
  const vehicleContext =
    initialVehicleContext && initialVehicleContext !== clearedContext ? initialVehicleContext : null;

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ContactFormInput, unknown, ContactFormData>({
    resolver: zodResolver(ContactSchema),
    defaultValues: { FeedbackType: defaultCategory },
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
        onSuccess?.();
      } else {
        toast.error(result.error?.message || t("contact.errFailed"), TOAST_OPTS);
      }
    } catch {
      toast.error(t("contact.errNetwork"), TOAST_OPTS);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formInner = (
    <>
      {!inModal && (
        <div className="text-center mb-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-ink">{t("contact.title")}</h2>
          <p className="text-sm text-ink-muted mt-1.5">
            {t("contact.subtitle")}
          </p>
        </div>
      )}

      {vehicleContext && (vehicleContext.Make || vehicleContext.Model) && (() => {
        const baseLabel = [vehicleContext.Year, vehicleContext.Make, vehicleContext.Model].filter(Boolean).join(" ");
        const rawTrim = (vehicleContext.Trim || "").trim();
        const modelPrefix = vehicleContext.Model ? `${vehicleContext.Model.toLowerCase()} ` : "";
        const cleanTrim =
          modelPrefix && rawTrim.toLowerCase().startsWith(modelPrefix)
            ? rawTrim.slice(modelPrefix.length).trim()
            : rawTrim;
        return (
          <div className="mb-4 p-3 bg-teal-50 dark:bg-teal-950/60 border border-teal-400 dark:border-teal-700 rounded-2xl flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-teal-900 dark:text-teal-200 min-w-0">
              <TowIcon name="pin" size={16} className="text-accent" />
              <span className="truncate">
                {t("contact.referencing")}{" "}
                <strong>{cleanTrim ? `${baseLabel} · ${cleanTrim}` : baseLabel}</strong>
              </span>
            </div>
            <Button size="sm" radius="full" variant="light" color="primary" className="rounded-full h-7 text-xs font-semibold shrink-0" onPress={() => { setClearedContext(initialVehicleContext ?? null); onClearVehicleContext?.(); }}>
              {t("contact.clearContext")}
            </Button>
          </div>
        );
      })()}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="FeedbackCategory" className="block text-xs font-semibold text-ink-muted">
            {t("contact.category")}
          </label>
          {inModal ? (
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 flex items-center text-accent" aria-hidden="true">
                <TowIcon
                  name={(FEEDBACK_TYPES.find((x) => x.key === feedbackType) ?? FEEDBACK_TYPES[0]).icon}
                  size={16}
                />
              </span>
              <select
                id="FeedbackCategory"
                aria-label={t("contact.category")}
                value={feedbackType}
                onChange={(e) => setFeedbackType(e.target.value)}
                className="w-full appearance-none bg-surface-deep border-2 border-edge-strong hover:border-primary focus:border-primary focus:outline-none rounded-2xl min-h-[48px] pl-10 pr-10 text-sm font-semibold text-ink transition-colors cursor-pointer"
              >
                {FEEDBACK_TYPES.map((ft) => (
                  <option key={ft.key} value={ft.key} className="bg-surface text-ink">
                    {t(ft.labelKey)}
                  </option>
                ))}
              </select>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="pointer-events-none absolute right-3.5 w-4 h-4 text-ink-subtle"
              >
                <path d="m6 8 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          ) : (
            <Select
              id="FeedbackCategory"
              aria-label={t("contact.category")}
              placeholder={t("contact.categoryPh")}
              variant="bordered"
              color="primary"
              selectedKeys={[feedbackType]}
              onChange={(e) => setFeedbackType(e.target.value)}
              renderValue={(items) => (
                <div className="flex items-center gap-2 min-w-0">
                  {items.map((item) => {
                    const ft = FEEDBACK_TYPES.find((x) => x.key === item.key);
                    return (
                      <span key={item.key} className="inline-flex items-center gap-2 min-w-0 text-sm font-semibold text-ink">
                        {ft && <TowIcon name={ft.icon} size={16} className="text-accent" />}
                        <span className="truncate">{item.textValue}</span>
                      </span>
                    );
                  })}
                </div>
              )}
              className="text-base"
              classNames={DARK_SELECT_CLASSES}
            >
              {FEEDBACK_TYPES.map((ft) => (
                <SelectItem
                  key={ft.key}
                  textValue={t(ft.labelKey)}
                  startContent={<TowIcon name={ft.icon} size={16} className="text-accent" />}
                  className="text-ink data-[hover=true]:bg-surface-raised data-[hover=true]:text-ink font-medium"
                >
                  {t(ft.labelKey)}
                </SelectItem>
              ))}
            </Select>
          )}
        </div>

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

        <div className="flex items-center justify-between p-3.5 rounded-2xl bg-surface-deep border border-edge">
          <span id="rating-label" className="text-xs sm:text-sm text-ink-muted font-semibold">{t("contact.ratingLabel")}</span>
          <div role="radiogroup" aria-labelledby="rating-label" className="flex gap-1">
            {[1, 2, 3, 4, 5].map((star) => {
              const isFilled = Boolean(rating && rating >= star);
              return (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  onClick={() => setRating(rating === star ? undefined : star)}
                  className={`w-8 h-8 transition-transform hover:scale-115 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-full flex items-center justify-center ${
                    isFilled ? "text-accent" : "text-ink-subtle hover:text-ink"
                  }`}
                  aria-label={star === 1 ? t("contact.starSingle", { n: star }) : t("contact.starPlural", { n: star })}
                >
                  <TowIcon name="star" size={19} filled={isFilled} duotone={false} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <label htmlFor="Message" className="block text-xs font-semibold text-ink-muted">
            {t("contact.message")}
          </label>
          <Textarea
            aria-label={t("contact.message")}
            id="Message"
            variant="bordered"
            disableAutosize
            rows={5}
            minRows={5}
            placeholder={feedbackType === "missing_vehicle" ? t("contact.missingPh") : t("contact.messagePh")}
            isInvalid={!!errors.Message}
            errorMessage={errors.Message?.message}
            color={errors.Message ? "danger" : "primary"}
            {...register("Message")}
            className="w-full text-base"
            classNames={TEXTAREA_CLASSES}
          />
        </div>

        <div className="pt-1">
          <Button type="submit" color="primary" radius="full" className="rounded-full w-full font-bold text-base py-6 shadow-md text-white dark:text-slate-950" size="lg" variant="solid" isLoading={isSubmitting}>
            {isSubmitting ? "..." : t("contact.submit")}
          </Button>
        </div>
      </form>
    </>
  );

  if (inModal) {
    return formInner;
  }

  return (
    <div id="feedback-section" className="w-full max-w-2xl mx-auto px-4 my-12">
      <Card className="bg-surface border border-edge shadow-md p-4 sm:p-8 rounded-2xl">
        <CardBody>{formInner}</CardBody>
      </Card>
    </div>
  );
};

export default ContactForm;
