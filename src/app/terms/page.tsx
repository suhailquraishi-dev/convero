import type { Metadata } from "next";
import { ProsePage } from "@/components/Prose";

export const metadata: Metadata = { title: "Terms", description: "Terms of use for Convero.", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <ProsePage title="Terms of use" subtitle="The short version: use it fairly, and keep your own copies.">
      <h2>Using Convero</h2>
      <p>You may use Convero for free to convert and edit files you have the right to use. Do not use it to process content you are not allowed to copy or modify.</p>
      <h2>Your content</h2>
      <p>You keep all rights to your files. Because browser tools run on your device, Convero does not receive or store them.</p>
      <h2>No warranty</h2>
      <p>
        Convero is provided as is. We test every tool before it is enabled, but conversions can differ from the original, for example when converting to a
        lossy format. Keep your original files until you have checked the results.
      </p>
      <h2>Changes</h2>
      <p>These terms may change as new features, such as accounts or server processing, are added. The date of the latest change will be shown here.</p>
    </ProsePage>
  );
}
