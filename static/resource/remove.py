import json

def remove_send_to(data):
    if isinstance(data, dict):
        if "send_to" in data:
            del data["send_to"]
        for key in data:
            remove_send_to(data[key])
    elif isinstance(data, list):
        for item in data:
            remove_send_to(item)

# Load the JSON data from the file
with open('./categories.json', 'r') as file:
    data = json.load(file)

# Remove all "send_to" parts
remove_send_to(data)

# Save the modified JSON data back to the file
with open('categories.json', 'w') as file:
    json.dump(data, file, indent=4)