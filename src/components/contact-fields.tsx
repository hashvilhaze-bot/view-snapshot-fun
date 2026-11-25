export function ContactFields({ example = false }: { example?: boolean }) {
  const noteId = example ? "example-contact-note" : "contact-note";
  return (
    <>
      <label>
        שם
        <input name="name" required autoComplete={example ? "off" : "name"} maxLength={120} />
      </label>
      <label>
        טלפון לחזרה
        <input
          name="phone"
          required
          type="tel"
          autoComplete={example ? "off" : "tel"}
          dir="ltr"
          minLength={7}
          maxLength={24}
        />
      </label>
      <label>
        דוא״ל (רשות)
        <input
          name="email"
          type="email"
          autoComplete={example ? "off" : "email"}
          dir="ltr"
          maxLength={254}
        />
      </label>
      <label htmlFor={noteId}>מה תרצו לשאול?</label>
      <textarea id={noteId} name="note" required maxLength={3000} rows={4} />
    </>
  );
}
