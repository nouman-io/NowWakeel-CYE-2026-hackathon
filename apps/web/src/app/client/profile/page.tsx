import { redirect } from "next/navigation";
import { RoutePage } from "@/components/route-page";
import { InputField, SelectField, TextField } from "@/components/form-fields";
import { PakistanLocationFields } from "@/components/pakistan-location-fields";
import { AccountProfile, ProfileSection } from "@/components/profile/profile";
import { EditProfile } from "@/components/profile/profile-form";
import { identityRequest, type Identity } from "@/lib/auth/identity";
import { accessToken } from "@/lib/auth/server";

export default async function Page() {
  const token = await accessToken();
  if (!token) redirect("/auth/login?next=%2Fclient%2Fprofile");
  const { data, status } = await identityRequest<Identity>("/me", token);
  if (!data) {
    if (status === 401) redirect("/auth/login?next=%2Fclient%2Fprofile");
    return <RoutePage title="Your profile" description="Your profile could not be loaded. Refresh to try again." />;
  }

  return (
    <AccountProfile role="client" name={data.displayName}>
      <EditProfile>
        <ProfileSection title="Personal information" description="Use your legal name for your account and case records." icon="user">
          <InputField label="Full legal name" name="displayName" defaultValue={data.displayName ?? ""} maxLength={100} readOnly={data.profileComplete} required />
          <InputField label="Phone number (optional)" name="mobileNumber" type="tel" autoComplete="tel"
            defaultValue={data.mobileNumber ?? ""} placeholder="+923001234567" maxLength={16} pattern="[+][1-9][0-9]{7,14}" />
        </ProfileSection>
        <ProfileSection title="Location" description="Find legal professionals in your area." icon="briefcase">
          <PakistanLocationFields initialCity={data.city ?? ""} initialDistrict={data.district ?? undefined} required saveProvince saveDivision />
          <TextField label="Street address (optional)" name="streetAddress" autoComplete="street-address" defaultValue={data.streetAddress ?? ""} maxLength={220} />
          <InputField label="Postal code (optional)" name="postalCode" inputMode="numeric" autoComplete="postal-code"
            defaultValue={data.postalCode ?? ""} maxLength={5} pattern="[0-9]{5}" />
        </ProfileSection>
        <ProfileSection title="Communication preferences" description="Choose the language you prefer for legal assistance." icon="settings">
          <SelectField label="Preferred language" name="language" defaultValue={data.language ?? ""} required options={[
            { value: "en", label: "English" }, { value: "ur", label: "Urdu" },
          ]} />
        </ProfileSection>
      </EditProfile>
    </AccountProfile>
  );
}
