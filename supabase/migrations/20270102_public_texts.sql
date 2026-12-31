-- Textes publics en base : lien de l'e-mail de contact, dates écrites en double et coquilles des pages légales.
update email_templates set body = replace(body, 'https://educalcul.fr/faq', 'https://educalcul.com/faq') where key = 'contact_user';

update legal_pages set sections = (
  select jsonb_agg(
    jsonb_set(s, '{content}', to_jsonb(
      regexp_replace(
        replace(replace(replace(s->>'content',
          'RCS de Versailles 108 436 445 : SIRET 108 436 445 00010', 'RCS de Versailles 108 436 445. SIRET : 108 436 445 00010'),
          'Les prix sont indiqués en euros, toutes taxes comprises (TTC), pour', 'Les prix sont indiqués en euros, pour'),
          E'\n\nLes prix sont indiqués en euros. L''Éditeur', E'\n\nL''Éditeur'),
        E'\\s*Date de dernière mise à jour : [^\\n]*\\.', '')
    ))
    order by n)
  from jsonb_array_elements(sections::jsonb) with ordinality as t(s, n)
)
where slug in ('cgv', 'cgu', 'mentions-legales', 'politique-confidentialite');
