import { HomeDark } from "@/features/home/HomeDark";
import { HomeLight } from "@/features/home/HomeLight";
import { HomePage } from "@/features/home/HomePage";
import { HomeSections } from "@/features/home/HomeSections";
import type { ThemeMode } from "@/lib/theme/theme";

export function HomeView({ serverTheme }: Readonly<{ serverTheme: ThemeMode }>) {
  return (
    <HomePage
      serverTheme={serverTheme}
      darkHero={<HomeDark />}
      lightHero={<HomeLight />}
    >
      <HomeSections />
    </HomePage>
  );
}
