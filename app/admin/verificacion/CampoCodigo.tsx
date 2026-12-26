export default function CampoCodigo({ error = false }: { error?: boolean }) {
  return <div className="campo"><label htmlFor="codigo">Código de seis números</label>
    <input id="codigo" name="codigo" inputMode="numeric" autoComplete="one-time-code" pattern="\s*\d{3}\s*\d{3}\s*" title="Seis números" maxLength={10} required aria-invalid={error || undefined} aria-describedby={error ? "codigo-error" : undefined} autoFocus={error} /></div>;
}
