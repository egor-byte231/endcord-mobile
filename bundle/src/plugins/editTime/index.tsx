import { tx } from "@core/i18n";
import { Card, Stack, Text, Button } from "@metro/common/components";
import { useState } from "react";
import moment from "moment";
import { definePlugin } from "../api";

function Preview() {
    const [original] = useState(() => new Date());
    const [hour, setHour] = useState(original.getHours());
    const [minute, setMinute] = useState(original.getMinutes());
    const preview = new Date(original.getTime());
    preview.setHours(hour, minute, 0, 0);
    return <Stack spacing={12}>
        <Card>
            <Text variant="heading-md/semibold">Timestamp test preview</Text>
            <Text variant="text-md/medium">Sample message — {moment(preview).format("LL h:mm A")}</Text>
            <Text variant="text-sm/medium" color="text-muted">Original: {moment(original).format("LL h:mm A")}</Text>
        </Card>
        <Button text={"Hour + (" + hour + ")"} onPress={() => setHour(h => (h + 1) % 24)} />
        <Button text="Hour -" onPress={() => setHour(h => (h + 23) % 24)} />
        <Button text={"Minute + (" + minute + ")"} onPress={() => setMinute(m => (m + 1) % 60)} />
        <Button text="Minute -" onPress={() => setMinute(m => (m + 59) % 60)} />
        <Button text="Reset" onPress={() => { setHour(original.getHours()); setMinute(original.getMinutes()); }} />
    </Stack>;
}

export default definePlugin({
    id: "endcord.edit-time",
    name: "EditTime",
    description: tx("Preview custom message times in an isolated test view"),
    icon: "ClockIcon",
    tags: ["Chat", "Customisation"],
    start() {},
    SettingsComponent: Preview,
});
