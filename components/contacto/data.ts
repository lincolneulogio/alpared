import { Clock, Mail, MapPin, Phone, type LucideIcon } from "lucide-react";
import { CONTACT_SUBJECTS } from "@/lib/contact";

export interface ContactChannel {
  icon: LucideIcon;
  title: string;
  value: string;
  note: string;
  href?: string;
  actionLabel?: string;
}

export const CONTACT_CHANNELS: ContactChannel[] = [
  {
    icon: Phone,
    title: "Teléfono / WhatsApp",
    value: "",
    note: "",
    actionLabel: "WhatsApp",
  },
  {
    icon: Mail,
    title: "Correo electrónico",
    value: "",
    note: "",
  },
  {
    icon: MapPin,
    title: "Dirección",
    value: "",
    note: "",
  },
  {
    icon: Clock,
    title: "Horario de atención",
    value: "",
    note: "",
  },
];

export { CONTACT_SUBJECTS };
