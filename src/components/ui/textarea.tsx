import * as React from "react"

import { cn } from "@/src/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-[7px] border border-neutral-200/60 bg-white px-2.5 py-2 text-xs text-neutral-800 transition duration-200 outline-none placeholder:text-neutral-800/50 focus-visible:border-neutral-400 focus-visible:ring-0 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-rose-300 md:text-xs",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
