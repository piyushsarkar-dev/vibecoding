import HeroSection from "@/components/custom-ui/HeroSection";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "VibeCoding | AI Tools, UI Components & Developer Resources",
  description:
    "VibeCoding is a curated collection of AI tools, UI component libraries, animation resources, prompt sites and developer websites to help you build faster and stay updated.",
};

const page = () => {
  return <HeroSection />;
};

export default page;
