/** Stands in for a part of the app until it is downloaded. */
export function LoadingPart({
  name,
  failed,
  onRetry,
}: {
  /** How a sentence about it starts, such as "The editor". */
  name: string
  failed: boolean
  onRetry: () => void
}) {
  return (
    <div className="loading-part">
      <p role="status">
        {failed
          ? `${name} could not be loaded. Your notes are safe. Check your connection and try again, or reload the page.`
          : `${name} is loading…`}
      </p>
      {failed && (
        <button type="button" className="primary-button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}
