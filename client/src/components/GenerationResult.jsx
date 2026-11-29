export default function GenerationResult({ data }) {
  if (!data) return null;

  if (typeof data === 'string') {
    return <div className="result"><p>{data}</p></div>;
  }

  if (Array.isArray(data)) {
    return (
      <div className="result">
        <ol className="interview-list">
          {data.map((item, idx) => (
            <li key={idx}>
              <b>{item?.question || String(item)}</b>
              {item?.whatToCover && <p className="muted-sm">{item.whatToCover}</p>}
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="result">
      {data.summary && (
        <>
          <h3>Professional summary</h3>
          <p>{data.summary}</p>
        </>
      )}
      {Array.isArray(data.bullets) && data.bullets.length > 0 && (
        <>
          <h3>Resume bullet points</h3>
          <ul>
            {data.bullets.map((bullet, idx) => (
              <li key={idx}>{bullet}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
