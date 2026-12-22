import { Input, type ActionState } from "@/components/form";
import { CITIES } from "@/lib/cities";

type Clinic = { clinicName: string; clinicAddress: string; city: string };

/** Clinic name, address and city, on doctor sign-up and in the doctor's profile. */
export function ClinicFields({ state, initial }: { state: ActionState; initial?: Clinic }) {
  return (
    <>
      <Input
        label="Clinic or hospital name"
        name="clinicName"
        autoComplete="organization"
        required
        state={state}
        defaultValue={initial?.clinicName}
      />
      <div className="grid gap-5 sm:grid-cols-[1.6fr_1fr]">
        <Input
          label="Street and area"
          name="clinicAddress"
          autoComplete="street-address"
          required
          state={state}
          defaultValue={initial?.clinicAddress}
        />
        <Input label="City or town" name="city" list="cities" autoComplete="address-level2" required state={state} defaultValue={initial?.city} />
      </div>
      <datalist id="cities">
        {CITIES.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
    </>
  );
}
