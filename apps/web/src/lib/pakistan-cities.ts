export const punjabDivisions: Readonly<Record<string, readonly string[]>> = {
  Lahore: ["Lahore", "Kasur", "Sheikhupura", "Nankana Sahib"],
  Rawalpindi: ["Rawalpindi", "Attock", "Chakwal", "Jhelum", "Murree", "Talagang"],
  Gujranwala: ["Gujranwala", "Sialkot", "Narowal"],
  Gujrat: ["Gujrat", "Hafizabad", "Mandi Bahauddin", "Wazirabad"],
  Faisalabad: ["Faisalabad", "Chiniot", "Jhang", "Toba Tek Singh"],
  Sargodha: ["Sargodha", "Khushab", "Mianwali", "Bhakkar"],
  Multan: ["Multan", "Khanewal", "Lodhran", "Vehari"],
  Sahiwal: ["Sahiwal", "Okara", "Pakpattan"],
  "Dera Ghazi Khan": ["Dera Ghazi Khan", "Taunsa", "Rajanpur", "Layyah", "Muzaffargarh", "Kot Addu"],
  Bahawalpur: ["Bahawalpur", "Bahawalnagar", "Rahim Yar Khan"],
};

const legacyDistricts: Readonly<Record<string, string>> = {
  Gojra: "Toba Tek Singh", Jaranwala: "Faisalabad", Kamalia: "Toba Tek Singh",
  "Mian Channu": "Khanewal", Sadiqabad: "Rahim Yar Khan", Taxila: "Rawalpindi", "Wah Cantt": "Rawalpindi",
};

export function punjabLocation(value: string) {
  const name = value.trim().toLowerCase().replace(/\s+(district|division)$/, "");
  const alias = Object.keys(legacyDistricts).find((city) => city.toLowerCase() === name);
  for (const [division, districts] of Object.entries(punjabDivisions)) {
    const district = districts.find((item) => item.toLowerCase() === name || item === legacyDistricts[alias ?? ""]);
    if (district) return { division, district };
  }
}
