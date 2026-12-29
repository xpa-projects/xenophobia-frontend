import type { ReactNode } from "react";
import { TextLink } from "@/components/brand/text-link";

/** A visitor's way in, in place of a button. */
export const signIn = (label: string): ReactNode => <TextLink href="/member/login">{label}</TextLink>;
