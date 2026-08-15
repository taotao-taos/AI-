import * as React from "react"

import { cn } from "@/src/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-[7px] border border-neutral-200/60 bg-white px-2.5 py-1 text-xs text-neutral-800 transition duration-200 outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-xs file:font-medium file:text-neutral-800 placeholder:text-neutral-800/50 focus-visible:border-neutral-400 focus-visible:ring-0 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-rose-300 md:text-xs",
        className
      )}
      {...props}
    />
  )
}

export { Input }
