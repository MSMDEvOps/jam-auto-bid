from PIL import Image
import sys

def remove_green_bg(input_path, output_path):
    try:
        img = Image.open(input_path)
        img = img.convert("RGBA")
        datas = img.getdata()

        newData = []
        for item in datas:
            # Check for pure green (allow tiny tolerance if compression noise exists)
            # R < 10, G > 240, B < 10 is a safe bet for "pure green" generation
            if item[0] < 50 and item[1] > 200 and item[2] < 50:
                newData.append((255, 255, 255, 0))
            else:
                newData.append(item)

        img.putdata(newData)
        img.save(output_path, "PNG")
        print("Success")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    input_file = sys.argv[1]
    output_file = sys.argv[2]
    remove_green_bg(input_file, output_file)
