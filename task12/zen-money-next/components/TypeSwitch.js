/** Переключатель «Расход / Доход» из двух радиокнопок */
export default function TypeSwitch({ name, value, onChange }) {
  return (
    <fieldset className="field">
      <legend className="field__label">Тип</legend>
      <div className="segmented">
        {[
          ['expense', 'Расход'],
          ['income', 'Доход'],
        ].map(([type, label]) => (
          <label key={type} className={`segmented__option segmented__option--${type}`}>
            <input type="radio" name={name} value={type} checked={value === type} onChange={() => onChange(type)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
