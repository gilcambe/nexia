// Logo oficial KERNEX (K angular azul→roxo). Usar sempre este — nunca o símbolo antigo.
export default function Marca({ alt = 38 }: { alt?: number }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <svg viewBox="0 0 230 195" width={alt} height={(alt * 195) / 230} aria-hidden="true">
        <defs>
          <linearGradient id="mka" x2=".6" y2="1">
            <stop stopColor="#12c8ff" />
            <stop offset="1" stopColor="#0a55ff" />
          </linearGradient>
          <linearGradient id="mkb" x2="1" y2="1">
            <stop stopColor="#5b46ff" />
            <stop offset="1" stopColor="#b13cff" />
          </linearGradient>
        </defs>
        <path fill="url(#mka)" d="M0 0h50v92L146 0h80L24 195H0z" />
        <path fill="url(#mkb)" d="m136 95-38 35 60 65h72z" />
      </svg>
      <span style={{ fontWeight: 800, letterSpacing: '.03em' }}>
        KERNEX <span style={{ fontWeight: 600, color: '#5566aa' }}>Contabilidade</span>
      </span>
    </span>
  );
}
