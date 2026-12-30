import AnimatedVLogo from "@/components/custom-ui/AnimatedVLogo";
import ShapeHero from "@/components/kokonutui/shape-hero";

const HeroSection = () => {
  return (
    <ShapeHero
      as="h2"
      className="min-h-dvh w-full justify-center pt-16 pb-36 sm:pt-16 sm:pb-44"
      eyebrow={<AnimatedVLogo className="aspect-[533/901] h-20 sm:h-24" />}
      fill={0.42}
      title="VibeCoding"
      description="A curated collection of AI tools, UI component libraries, animation resources, prompt sites and developer websites to help you build faster and stay updated."
    />
  );
};

export default HeroSection;
