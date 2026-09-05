import type { Metadata } from "next";
import { PinsClient } from "./PinsClient";

export const metadata: Metadata = {
  title: "Pins",
};

export default function PinsPage() {
  return <PinsClient />;
}
