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

export const punjabDistrictCoords: Readonly<Record<string, { latitude: number; longitude: number }>> = {
  Lahore: { latitude: 31.5204, longitude: 74.3587 },
  Kasur: { latitude: 31.1165, longitude: 74.4467 },
  Sheikhupura: { latitude: 31.7131, longitude: 73.9783 },
  "Nankana Sahib": { latitude: 31.4492, longitude: 73.7125 },
  Rawalpindi: { latitude: 33.5651, longitude: 73.0169 },
  Attock: { latitude: 33.7660, longitude: 72.3609 },
  Chakwal: { latitude: 32.9328, longitude: 72.8630 },
  Jhelum: { latitude: 32.9425, longitude: 73.7257 },
  Murree: { latitude: 33.9070, longitude: 73.3943 },
  Talagang: { latitude: 32.9277, longitude: 72.4159 },
  Gujranwala: { latitude: 32.1877, longitude: 74.1945 },
  Sialkot: { latitude: 32.4945, longitude: 74.5229 },
  Narowal: { latitude: 32.1014, longitude: 74.8730 },
  Gujrat: { latitude: 32.5731, longitude: 74.0750 },
  Hafizabad: { latitude: 32.0712, longitude: 73.6895 },
  "Mandi Bahauddin": { latitude: 32.5861, longitude: 73.4917 },
  Wazirabad: { latitude: 32.4432, longitude: 74.1200 },
  Faisalabad: { latitude: 31.4504, longitude: 73.1350 },
  Chiniot: { latitude: 31.7200, longitude: 72.9789 },
  Jhang: { latitude: 31.2681, longitude: 72.3181 },
  "Toba Tek Singh": { latitude: 30.9727, longitude: 72.4827 },
  Sargodha: { latitude: 32.0836, longitude: 72.6711 },
  Khushab: { latitude: 32.2967, longitude: 72.3525 },
  Mianwali: { latitude: 32.5839, longitude: 71.5370 },
  Bhakkar: { latitude: 31.6253, longitude: 71.0657 },
  Multan: { latitude: 30.1575, longitude: 71.5249 },
  Khanewal: { latitude: 30.3017, longitude: 71.9321 },
  Lodhran: { latitude: 29.5339, longitude: 71.6324 },
  Vehari: { latitude: 30.0445, longitude: 72.3556 },
  Sahiwal: { latitude: 30.6682, longitude: 73.1114 },
  Okara: { latitude: 30.8081, longitude: 73.4458 },
  Pakpattan: { latitude: 30.3431, longitude: 73.3894 },
  "Dera Ghazi Khan": { latitude: 30.0489, longitude: 70.6455 },
  Taunsa: { latitude: 30.7036, longitude: 70.6505 },
  Rajanpur: { latitude: 29.1035, longitude: 70.3297 },
  Layyah: { latitude: 30.9613, longitude: 70.9390 },
  Muzaffargarh: { latitude: 30.0726, longitude: 71.1938 },
  "Kot Addu": { latitude: 30.4691, longitude: 70.9670 },
  Bahawalpur: { latitude: 29.3956, longitude: 71.6836 },
  Bahawalnagar: { latitude: 29.9987, longitude: 73.2536 },
  "Rahim Yar Khan": { latitude: 28.4212, longitude: 70.2989 },
};

export function punjabCityCoords(value?: string | null): { latitude: number; longitude: number } | null {
  if (!value) return null;
  const match = punjabLocation(value);
  if (match && Object.hasOwn(punjabDistrictCoords, match.district)) {
    return punjabDistrictCoords[match.district];
  }
  const normalized = value.trim().toLowerCase().replace(/\s+(district|division)$/, "");
  for (const [city, coords] of Object.entries(punjabDistrictCoords)) {
    if (city.toLowerCase() === normalized) return coords;
  }
  return null;
}

export function punjabLocation(value: string) {
  const name = value.trim().toLowerCase().replace(/\s+(district|division)$/, "");
  const alias = Object.keys(legacyDistricts).find((city) => city.toLowerCase() === name);
  for (const [division, districts] of Object.entries(punjabDivisions)) {
    const district = districts.find((item) => item.toLowerCase() === name || item === legacyDistricts[alias ?? ""]);
    if (district) return { division, district };
  }
}
