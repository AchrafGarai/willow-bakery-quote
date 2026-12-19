import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// Every look is a recipe in app/theme.css; variants only pick one.
const buttonVariants = cva("[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4", {
  variants: {
    variant: {
      default: "pressable",
      secondary: "pressable pressable-white",
      outline: "pressable pressable-white",
      dark: "pressable pressable-ink",
      ghost: "link no-underline",
      link: "link",
    },
    size: {
      default: "",
      sm: "pressable-sm",
      lg: "pressable-lg",
    },
  },
  defaultVariants: { variant: "default", size: "default" },
})

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
