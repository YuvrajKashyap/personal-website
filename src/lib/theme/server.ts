import "server-only";
import { cookies } from "next/headers";
import { resolveTheme, THEME_COOKIE_NAME } from "./theme";

export async function getRequestTheme() {
  return resolveTheme((await cookies()).get(THEME_COOKIE_NAME)?.value);
}
