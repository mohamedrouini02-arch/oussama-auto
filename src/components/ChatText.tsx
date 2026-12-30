import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { keepNumbers } from '../lib/bidi'

/** Links to pages of this site only: [Kia Seltos](/cars/kia-seltos). Anything else stays plain text. */
const LINK = /\[([^\]]+)\]\((\/[\w/?=&-]*)\)/g

export default function ChatText({ text, onLeave }: { text: string; onLeave: () => void }) {
    const parts = text.replace(/\*\*/g, '').split(LINK)
    return (
        <>
            {parts.map((part, index) => {
                if (index % 3 === 0) return <Fragment key={index}>{keepNumbers(part)}</Fragment>
                if (index % 3 === 1) return <Link key={index} to={parts[index + 1]} onClick={onLeave}>{part}</Link>
                return null
            })}
        </>
    )
}
