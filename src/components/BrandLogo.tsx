import { motion } from 'motion/react';

export const OFFICIAL_LOGO_URL = '/assets/aistudio/logo_0bdcde67.png';

export function BrandPinMark({ size = 34 }: { size?: number }) {
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      whileHover={{ scale: 1.08, y: -2 }}
      transition={{ type: 'spring', stiffness: 420, damping: 20 }}
      className="shrink-0"
      aria-hidden="true"
    >
      <path
        d="M32 4C18.745 4 8 14.745 8 28c0 16.5 24 32 24 32s24-15.5 24-32C56 14.745 45.255 4 32 4z"
        fill="#F15A24"
      />
      <circle cx="32" cy="27" r="15" fill="#FFFFFF" />
      {/* Cutting chai glass */}
      <path d="M23 22h11l-1.5 11.5h-8L23 22z" fill="#FFF0E8" stroke="#B83B11" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M26 22v11.5M31 22v11.5" stroke="#F15A24" strokeWidth="1.4" />
      {/* Chai steam */}
      <path d="M27 18.5c0-1.5 1.5-2 1.5-3.5M30.5 19c0-1.3 1.2-1.8 1.2-3" stroke="#B83B11" strokeWidth="1.4" strokeLinecap="round" />
      {/* Warm diya */}
      <path d="M33 31c0 2.5 2.5 4.2 5.5 4.2S44 33.5 44 31H33z" fill="#B83B11" />
      <path d="M38.5 24.5c1.5 1.8 2 3.2 0 5-2-1.8-1.5-3.2 0-5z" fill="#F59E0B" />
    </motion.svg>
  );
}

export function BrandWordmark({
  onClick,
  showTagline = false,
}: {
  onClick?: () => void;
  showTagline?: boolean;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F15A24] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
    >
      <BrandPinMark size={34} />
      <span className="flex flex-col leading-none">
        <span className="font-display font-bold text-xl tracking-tight text-[#252525]">
          NEX<span className="text-[#F15A24]">HOOD</span>
        </span>
        {showTagline && (
          <span className="text-[11px] font-medium text-[#858585] mt-0.5">
            Pehle Padosi, Phir Duniya.
          </span>
        )}
      </span>
    </motion.button>
  );
}
