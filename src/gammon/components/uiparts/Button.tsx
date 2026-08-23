import './button.css'

export function Button(props: JSX.IntrinsicElements['button']) {
    const { className = '', type = 'button', ...buttonProps } = props

    return (
        <button
            type={type}
            className={`button ${className}`.trim()}
            {...buttonProps}
        />
    )
}
