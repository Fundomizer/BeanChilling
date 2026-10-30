import { getOutbox } from '../offline/outbox';
import { confirmDestructive } from '../../utils/confirmDestructive';
import { signOut } from './session';

/**
 * Signs out, first saying so when changes are still waiting to upload (Figma
 * "Profile · sign out with changes waiting"). They aren't lost -- the outbox
 * is kept per account and uploads the next time the same person signs in --
 * but they won't upload while signed out, and a user handing the phone over
 * should know that before they do. Staying signed in is the filled button.
 */
export async function signOutChecked(): Promise<void> {
    const waiting = (await getOutbox()).length
    if (waiting === 0) {
        signOut()
        return
    }

    const changes = waiting === 1 ? '1 change' : `${waiting} changes`
    const confirmed = await confirmDestructive({
        title: `Sign out with ${changes} not uploaded?`,
        message: `${waiting === 1 ? 'It stays' : 'They stay'} saved on this phone and upload the next time you `
            + 'sign in with this account, but not while you are signed out. Connect to the internet first so '
            + `${waiting === 1 ? 'it uploads' : 'they upload'} now.`,
        confirmLabel: 'Sign out anyway',
        cancelLabel: 'Stay signed in',
        emphasis: 'cancel',
    })
    if (confirmed) signOut()
}
