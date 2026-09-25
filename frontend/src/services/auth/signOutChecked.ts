import { Alert } from 'react-native';
import { getOutbox } from '../offline/outbox';
import { signOut } from './session';

/**
 * Signs out, first saying so when changes are still waiting to upload. They
 * aren't lost -- the outbox is kept per account and uploads the next time the
 * same person signs in -- but they won't upload while signed out, and a user
 * handing the phone over should know that before they do.
 */
export async function signOutChecked(): Promise<void> {
    const waiting = (await getOutbox()).length
    if (waiting === 0) {
        signOut()
        return
    }

    const changes = waiting === 1 ? '1 change' : `${waiting} changes`
    Alert.alert(
        `${changes} not uploaded yet`,
        `${changes === '1 change' ? 'It stays' : 'They stay'} saved on this phone and upload the next time you `
            + 'sign in with this account, but not while you are signed out.',
        [
            { text: 'Stay signed in', style: 'cancel' },
            { text: 'Sign out', onPress: signOut },
        ],
        { cancelable: true },
    )
}
