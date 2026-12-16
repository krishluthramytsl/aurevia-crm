import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";
import type { ComponentProps } from "react";
const buttonVariants = cva("button focus-visible:outline-2 disabled:opacity-60");
export function Button({ className, asChild = false, ...props }: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & {asChild?:boolean}) {
 const Component = asChild ? Slot : "button";
 return <Component className={buttonVariants({className})} {...props} />;
}