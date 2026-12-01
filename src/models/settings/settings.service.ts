import { ISiteSettings } from "./settings.interface";
import { SiteSettings } from "./settings.model";


const defaultSettings: Partial<ISiteSettings> = {
  siteName: "HomeConnect",
  siteDescription: "Your trusted property rental platform",
  siteUrl: "https://homeconnect.com",
  contactEmail: "support@homeconnect.com",
  contactPhone: "+880-1234-567890",
  enableRegistration: true,
  enableEmailVerification: true,
};

const getSettings = async (): Promise<ISiteSettings> => {
  let settings = await SiteSettings.findOne();
  if (!settings) {
    settings = await SiteSettings.create(defaultSettings);
  }
  return settings;
};

const updateSettings = async (payload: Partial<ISiteSettings>): Promise<ISiteSettings | null> => {
  let settings = await SiteSettings.findOne();
  if (!settings) {
    settings = await SiteSettings.create({ ...defaultSettings, ...payload });
    return settings;
  }

  Object.assign(settings, payload);
  await settings.save();
  return settings;
};

export const settingsService = {
  getSettings,
  updateSettings,
};
