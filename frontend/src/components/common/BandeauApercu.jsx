/** En-tête commun aux pages des modules : titre et sous-titre. */
export default function BandeauApercu({ titre, texte }) {
  return (
    <div className="entete-module">
      <h1>{titre}</h1>
      {texte && <p>{texte}</p>}
    </div>
  )
}
