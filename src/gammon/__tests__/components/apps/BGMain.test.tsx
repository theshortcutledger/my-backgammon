import { fireEvent, render, screen } from '@testing-library/react'
import { BGMain } from '../../../components/apps/BGMain'

describe('ProxyGammon entry flow', () => {
    test('offers fast computer and local matches before advanced setup', () => {
        render(<BGMain />)

        expect(
            screen.getByRole('button', { name: 'Play against computer' })
        ).toBeInTheDocument()
        expect(
            screen.getByRole('button', { name: 'Two players' })
        ).toBeInTheDocument()
        expect(screen.getByText('Match length')).not.toBeVisible()
    })

    test('starts a standard three-point local match in one action', () => {
        render(<BGMain />)

        fireEvent.click(screen.getByRole('button', { name: 'Two players' }))

        expect(screen.getByTestId('tid_gammonboard')).toBeInTheDocument()
        expect(screen.getByText('3-point match')).toBeInTheDocument()
        expect(
            screen.getByRole('button', { name: 'New match' })
        ).toBeInTheDocument()
    })
})
