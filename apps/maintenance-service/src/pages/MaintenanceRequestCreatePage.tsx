import { z } from "zod";
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormSelect,
  FormTextarea,
  FormTextInput,
  showToast,
  useForm,
  zodResolver,
  type Resolver,
} from "@repo/ui";
import { Link, useNavigate } from "react-router-dom";
import { useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import { MaintenanceEntityCombobox } from "../components/MaintenanceEntityCombobox";
import type { MaintenanceTicketEntityType } from "../shared/maintenance.types";

const ENTITY_TYPES = ["PROJECT", "BUILDING", "FLOOR", "UNIT"] as const;

const schema = z.object({
  entityType: z.enum(ENTITY_TYPES),
  entityId: z.coerce.number().int().positive("Please choose an entity"),
  title: z.string().trim().min(1, "Title is required"),
  description: z.string().trim().min(1, "Description is required"),
});

type FormValues = z.infer<typeof schema>;

export function MaintenanceRequestCreatePage() {
  const navigate = useNavigate();
  const { createTicket } = useMaintenanceTickets();
  const form = useForm<FormValues>({
    defaultValues: {
      entityType: "PROJECT",
      entityId: 0,
      title: "",
      description: "",
    },
    resolver: zodResolver(schema) as unknown as Resolver<FormValues>,
    mode: "onBlur",
  });

  const entityType = form.watch("entityType");

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await createTicket({
        entityType: values.entityType as MaintenanceTicketEntityType,
        entityId: values.entityId,
        title: values.title,
        description: values.description,
      });
      showToast.success({ title: "Maintenance request created" });
      navigate("/maintenance");
    } catch (e) {
      showToast.error({
        title: "Could not create request",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    }
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Admin request</p>
        <h2 className="text-2xl font-semibold">New maintenance request</h2>
        <p className="text-sm text-muted-foreground">
          Choose entity type and target entity before submitting the request.
        </p>
      </div>

      <Form {...form}>
        <form className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-6" onSubmit={(e) => void onSubmit(e)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormSelect
              form={form}
              name="entityType"
              label="Entity type"
              required
              options={ENTITY_TYPES.map((type) => ({ value: type, label: type[0] + type.slice(1).toLowerCase() }))}
            />

            <FormField
              control={form.control}
              name="entityId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {entityType[0] + entityType.slice(1).toLowerCase()} <span className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <MaintenanceEntityCombobox
                      entityType={entityType as MaintenanceTicketEntityType}
                      value={typeof field.value === "number" && field.value > 0 ? field.value : null}
                      onChange={(id) => field.onChange(id)}
                      invalid={Boolean(form.formState.errors.entityId)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormTextInput form={form} name="title" label="Title" required />
          </div>

          <FormTextarea form={form} name="description" label="Description" required rows={5} />

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={form.formState.isSubmitting}>
              Create request
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link to="/maintenance">Cancel</Link>
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
