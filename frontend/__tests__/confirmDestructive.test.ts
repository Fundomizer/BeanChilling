import { Alert, AlertButton, AlertOptions } from 'react-native';
import { confirmDestructive } from '../src/utils/confirmDestructive';

const request = { title: 'Delete "Tree 1"?', message: "This can't be undone.", confirmLabel: 'Delete tree' };

/** Opens the dialog, then does whatever `act` does with the buttons it was shown. */
function answer(act: (buttons: AlertButton[], options?: AlertOptions) => void) {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons, options) => {
        act(buttons ?? [], options);
    });
    const result = confirmDestructive(request);
    return { result, alert };
}

afterEach(() => jest.restoreAllMocks());

test('names the action on the button, not a bare OK, and offers Cancel', () => {
    const { alert } = answer(() => undefined);

    const [title, message, buttons, options] = alert.mock.calls[0];
    expect(title).toBe('Delete "Tree 1"?');
    expect(message).toBe("This can't be undone.");
    expect(buttons?.map((b) => [b.text, b.style])).toEqual([
        ['Cancel', 'cancel'],
        ['Delete tree', 'destructive'],
    ]);
    // Tapping outside the dialog backs out too
    expect(options?.cancelable).toBe(true);
});

test('deletes only when the destructive button is pressed', async () => {
    const { result } = answer((buttons) => buttons[1].onPress?.());
    await expect(result).resolves.toBe(true);
});

test('keeps the record on Cancel', async () => {
    const { result } = answer((buttons) => buttons[0].onPress?.());
    await expect(result).resolves.toBe(false);
});

test('keeps the record when the dialog is dismissed without a choice', async () => {
    const { result } = answer((_buttons, options) => options?.onDismiss?.());
    await expect(result).resolves.toBe(false);
});
