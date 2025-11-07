import { LitElement, html, css } from 'lit';
import imageCompression from 'browser-image-compression';

class ChatFileUpload extends LitElement {
    static styles = css`
        /* Add your CSS here */
    `;

    render() {
        return html`
            <button class="custom-button" @click="${this.uploadFile}">Add Photo/Video</button>
            <input type="file" accept="image/*,video/*" @change="${this.handleFileChange}" />
        `;
    }

    uploadFile() {
        console.log('Upload file');
        const fileInput = this.shadowRoot.querySelector('input');
        fileInput.click();
    }

    async handleFileChange(e) {
        const file = e.target.files[0];
        if (!file) return;

        const options = {
            maxSizeMB: 10,
            maxWidthOrHeight: 1920,
            useWebWorker: true,
        };

        try {
            const compressedFile = await imageCompression(file, options);
            // Now you can send `compressedFile` to your server
            console.log('Compressed file:', compressedFile);
        } catch (error) {
            console.error('Error occurred while compressing the file', error);
        }
    }
}

customElements.define('chat-file-upload', ChatFileUpload);