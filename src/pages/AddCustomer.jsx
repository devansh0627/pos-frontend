import CreateRecordForm from "../admin/CreateRecordForm";
import SetupField from "../admin/SetupField";

function readCustomer(form) {
  const name = form.get("name").trim();
  const phone = form.get("phone");
  const member = form.has("member");
  const errors = {};

  if (!name || name.length > 255) errors.name = "Enter a customer name of 1 to 255 characters.";
  if (phone.length > 40 || !/^\+?\d{7,15}$/.test(phone.replace(/[ ().-]/g, ""))) {
    errors.phone = "Enter a phone number with 7 to 15 digits, optionally starting with +.";
  }

  return { errors, payload: { name, phone, member } };
}

export default function AddCustomer() {
  return (
    <CreateRecordForm record="customer" path="/api/v1/customers" listPath="/viewCustomers" listLabel="Customers" readForm={readCustomer}>
      {(errors) => (
        <>
          <SetupField name="name" label="Customer name" error={errors.name} required maxLength={255} />
          <SetupField name="phone" label="Phone number" type="tel" autoComplete="tel" error={errors.phone} required maxLength={40} />
          <label className="pos-label flex min-h-11 items-center gap-2">
            <input type="checkbox" name="member" className="size-5 accent-(--pos-teal) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--pos-focus)" />
            Member
          </label>
        </>
      )}
    </CreateRecordForm>
  );
}
