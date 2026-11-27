import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-[#1D8A42]" />,
        info: <InfoIcon className="size-4 text-[#0071E3]" />,
        warning: <TriangleAlertIcon className="size-4 text-[#C46D00]" />,
        error: <OctagonXIcon className="size-4 text-[#D70015]" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "#FFFFFF",
          "--normal-text": "#1D1D1F",
          "--normal-border": "rgba(0, 0, 0, 0.08)",
          "--border-radius": "12px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast shadow-[0_8px_24px_rgba(0,0,0,0.08)]",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
