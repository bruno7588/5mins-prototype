import type { CSSProperties } from 'react'

/** Library "speed" (State=Enabled, Type=linear, EC26cSVe9KNTCWXvYovakw 9986:43904). */
interface SpeedIconProps {
  size?: number
  color?: string
  className?: string
  style?: CSSProperties
}

function SpeedIcon({ size = 24, color = 'currentColor', className, style }: SpeedIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <path
        d="M20 13C20 14.8496 19.3723 16.5527 18.3183 17.9077C17.9792 18.3437 17.9735 18.9735 18.364 19.364C18.7545 19.7545 19.3921 19.7574 19.7419 19.33C21.1532 17.6059 22 15.4018 22 13C22 7.47715 17.5228 3 12 3C6.47715 3 2 7.47715 2 13C2 15.4018 2.84678 17.6059 4.25809 19.33C4.60793 19.7574 5.24552 19.7545 5.63605 19.364C6.02657 18.9735 6.02084 18.3437 5.68176 17.9077C4.62772 16.5527 4 14.8496 4 13C4 8.58172 7.58172 5 12 5C16.4183 5 20 8.58172 20 13ZM16.0001 9.00008C15.6096 8.60955 14.9764 8.60955 14.5859 9.00008L11.5001 12.0859C11.1096 12.4764 11.1096 13.1096 11.5001 13.5001C11.8906 13.8906 12.5238 13.8906 12.9143 13.5001L16.0001 10.4143C16.3906 10.0238 16.3906 9.3906 16.0001 9.00008Z"
        fill={color}
      />
    </svg>
  )
}

export default SpeedIcon
