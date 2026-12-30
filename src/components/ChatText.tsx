import { Fragment } from 'react'
import { Link } from 'react-router-dom'

/** Links to pages of this site only: [Kia Seltos](/cars/kia-seltos). Anything else stays plain text. */
const LINK = /\[([^\]]+)\]\((\/[\w/?=&-]*)\)/g

/** "41 230" would read "230 41" inside an Arabic sentence, so each number is kept together. */
const SPACED_NUMBER = /(\b\d{1,3}(?:[ \u00a0\u202f]\d{3})+\b)/

const withNumbers = (text: string) =>
    text.split(SPACED_NUMBER).map((part, index) => (index % 2 ? <bdi key={index} dir="ltr" className="chat-number">{part}</bdi> : part))

export default function ChatText({ text, onLeave }: { text: string; onLeave: () => void }) {
    const parts = text.replace(/\*\*/g, '').split(LINK)
    return (
        <>
            {parts.map((part, index) => {
                if (index % 3 === 0) return <Fragment key={index}>{withNumbers(part)}</Fragment>
                if (index % 3 === 1) return <Link key={index} to={parts[index + 1]} onClick={onLeave}>{part}</Link>
                return null
            })}
        </>
    )
}
