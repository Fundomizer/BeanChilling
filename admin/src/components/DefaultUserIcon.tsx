type DefaultUserIconProps =
    { name: string } |
    { fname: string, lname: string }

/**
 * Sample usage `DefaultUserIcon({fname: John, lname: Doe})`
* @param props Either pass in an object containing the fullname here or the first & last name
*/
export default function DefaultUserIcon(props: DefaultUserIconProps) {
    const initials =
        "name" in props
            ? props.name
                .split(" ")
                .map(n => n[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()
            : `${props.fname[0]}${props.lname[0]}`.toUpperCase();

    return (
        <div className="bg-[#F2E9E1] rounded-full size-10 flex items-center justify-center">
            <span>{initials}</span>
        </div>
    );
}