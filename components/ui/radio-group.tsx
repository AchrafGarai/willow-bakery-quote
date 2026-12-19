"use client"

import { Radio as RadioPrimitive } from "@base-ui/react/radio"
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group"
import { cn } from "cn"

function RadioGroup({ className, ...props }: RadioGroupPrimitive.Props) {
  return <RadioGroupPrimitive data-slot="radio-group" className={cn("grid w-full gap-2", className)} {...props} />
}

// Look comes from the `tick tick-round` recipe in app/theme.css.
function RadioGroupItem({ className, ...props }: RadioPrimitive.Root.Props) {
  return (
    <RadioPrimitive.Root data-slot="radio-group-item" className={cn("tick tick-round", className)} {...props}>
      <RadioPrimitive.Indicator data-slot="radio-group-indicator" className="size-2 rounded-full bg-current" />
    </RadioPrimitive.Root>
  )
}

export { RadioGroup, RadioGroupItem }
