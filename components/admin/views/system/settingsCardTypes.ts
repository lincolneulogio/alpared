import type { Dispatch, SetStateAction } from "react";

import type { StoreSettings } from "@/components/admin/data";

export type SettingsFieldSetter = (key: keyof StoreSettings, value: string | number | null) => void;

export type SettingsCardProps = {
  form: StoreSettings;
  set: SettingsFieldSetter;
  setForm: Dispatch<SetStateAction<StoreSettings>>;
};
