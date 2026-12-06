import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "../ui/input-group";
import { PlusIcon, ArrowUpIcon } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";

type PromptInputProps = {
  onSend?: (message: string) => void;
  disabled?: boolean;
};

export function PromptInput({ onSend, disabled = false }: PromptInputProps) {
  const formRef = useRef<HTMLFormElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [text, setText] = useState("");
  const canSend = text.trim().length > 0;

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled || !canSend || !onSend) return;
    onSend(text.trim());
    setText("");
  };

  return (
    <form ref={formRef} onSubmit={onSubmit}>
      <InputGroup>
        <InputGroupTextarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Ask about your documents..."
          className="p-3"
          disabled={disabled}
        />
        <InputGroupAddon align="block-end">
          <InputGroupButton
            size="icon-sm"
            variant="outline"
            className="rounded-full"
            aria-label="Attach files"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            <PlusIcon />
          </InputGroupButton>
          <InputGroupButton
            type="submit"
            size="icon-sm"
            variant="default"
            className="ml-auto rounded-full"
            disabled={disabled || !canSend}
            aria-label="Send"
          >
            <ArrowUpIcon />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
