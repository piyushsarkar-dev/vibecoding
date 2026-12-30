import ShapeHero from "@/components/kokonutui/shape-hero";
import Image from "next/image";

const HeroSection = () => {
  return (
    <ShapeHero
      as="h2"
      className="min-h-dvh w-full justify-center pt-16 pb-36 sm:pt-16 sm:pb-44"
      fill={0.42}
      eyebrow={
        <Image
          src="/logo.png"
          alt="VibeCoding logo"
          width={533}
          height={901}
          loading="eager"
          className="h-20 w-auto object-contain sm:h-24"
        />
      }
      title="VibeCoding"
      description="A curated collection of AI tools, UI component libraries, animation resources, prompt sites and developer websites to help you build faster and stay updated."
    />
  );
};

export default HeroSection;
