
package com.tmri.tfc.webservice;

import java.util.ArrayList;
import java.util.List;
import javax.xml.bind.annotation.XmlAccessType;
import javax.xml.bind.annotation.XmlAccessorType;
import javax.xml.bind.annotation.XmlElement;
import javax.xml.bind.annotation.XmlType;


/**
 * <p>FileItemArray complex type的 Java 类。
 * 
 * <p>以下模式片段指定包含在此类中的预期内容。
 * 
 * <pre>
 * &lt;complexType name="FileItemArray">
 *   &lt;complexContent>
 *     &lt;restriction base="{http://www.w3.org/2001/XMLSchema}anyType">
 *       &lt;sequence>
 *         &lt;element name="FileItem" type="{http://webservice.tfc.tmri.com}FileItem" maxOccurs="unbounded" minOccurs="0"/>
 *       &lt;/sequence>
 *     &lt;/restriction>
 *   &lt;/complexContent>
 * &lt;/complexType>
 * </pre>
 * 
 * 
 */
@XmlAccessorType(XmlAccessType.FIELD)
@XmlType(name = "FileItemArray", propOrder = {
    "fileItem"
})
public class FileItemArray {

    @XmlElement(name = "FileItem", nillable = true)
    protected List<FileItem> fileItem;

    /**
     * Gets the value of the fileItem property.
     * 
     * <p>
     * This accessor method returns a reference to the live list,
     * not a snapshot. Therefore any modification you make to the
     * returned list will be present inside the JAXB object.
     * This is why there is not a <CODE>set</CODE> method for the fileItem property.
     * 
     * <p>
     * For example, to add a new item, do as follows:
     * <pre>
     *    getFileItem().add(newItem);
     * </pre>
     * 
     * 
     * <p>
     * Objects of the following type(s) are allowed in the list
     * {@link FileItem }
     * 
     * 
     */
    public List<FileItem> getFileItem() {
        if (fileItem == null) {
            fileItem = new ArrayList<FileItem>();
        }
        return this.fileItem;
    }

}
