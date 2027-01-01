import CreateRecordForm from "../admin/CreateRecordForm";
import SetupField from "../admin/SetupField";

function readProduct(form) {
  const name = form.get("name").trim();
  const price = form.get("price").trim();
  const stock = form.get("openingStock").trim();
  const discount = form.get("memberDiscountPercent").trim();
  const openingStock = Number(stock);
  const errors = {};

  if (!name || name.length > 255) errors.name = "Enter a product name of 1 to 255 characters.";
  if (!/^\d{1,17}(?:\.\d{1,2})?$/.test(price)) {
    errors.price = "Enter a non-negative price with up to 17 whole digits and two decimal places.";
  }
  if (!/^\d+$/.test(stock) || !Number.isSafeInteger(openingStock)) {
    errors.openingStock = "Enter a whole number from 0 to 9,007,199,254,740,991.";
  }
  if (discount && (!/^\d{1,3}(?:\.\d{1,2})?$/.test(discount) || Number(discount) > 100)) {
    errors.memberDiscountPercent = "Enter a percentage from 0 to 100 with up to two decimal places.";
  }

  const payload = { name, price, openingStock };
  if (discount) payload.memberDiscountPercent = discount;
  return { errors, payload };
}

export default function AddProduct() {
  return (
    <CreateRecordForm record="product" path="/api/v1/products" listPath="/viewProducts" listLabel="Products" readForm={readProduct}>
      {(errors) => (
        <>
          <SetupField name="name" label="Product name" error={errors.name} required maxLength={255} />
          <SetupField name="price" label="Price (₱)" error={errors.price} required inputMode="decimal" />
          <SetupField name="openingStock" label="Opening stock" error={errors.openingStock} required inputMode="numeric" />
          <SetupField name="memberDiscountPercent" label="Member discount (%)" error={errors.memberDiscountPercent}
            inputMode="decimal" placeholder="0" hint="Optional. Leave blank to use 0%." />
        </>
      )}
    </CreateRecordForm>
  );
}
